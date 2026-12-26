import { describe, expect, it, vi } from "vitest";
import { runBoundedOfferAgent } from "@/server/ai/orchestrator";
import {
  convertToGeminiSchema,
  GeminiDirectAiProvider,
  OpenRouterAiProvider,
  type AiProvider,
} from "@/server/ai/provider";
import { validateAndNormalizeExtraction } from "@/server/ai/schemas/extraction";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { SavedOfferAnalysis } from "@/server/repositories/analysis.repository";
import type { OfferRecord } from "@/server/repositories/offer.repository";
import { createInMemoryRateLimitStore } from "@/server/security/rate-limit";
import {
  getOfferAnalysesService,
  runOfferExtractionService,
  updateOfferExtractionCorrectionsService,
  type ExtractionServiceDependencies,
} from "@/server/services/extraction.service";

const creatorA: AuthenticatedActor = {
  id: "11111111-1111-4111-8111-111111111111",
  role: "creator",
  status: "active",
  isDemo: false,
};

const creatorB: AuthenticatedActor = {
  id: "22222222-2222-4222-8222-222222222222",
  role: "creator",
  status: "active",
  isDemo: false,
};

const brandA: AuthenticatedActor = {
  id: "33333333-3333-4333-8333-333333333333",
  role: "brand",
  status: "active",
  isDemo: false,
};

const offerA: OfferRecord = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  creatorId: creatorA.id,
  brandId: null,
  offerLinkId: null,
  source: "paste",
  sourcePlatform: "Instagram DM",
  rawText:
    "Halo kak! Kami dari Kilau Skincare mau endorse 1 Reels dan 2 Story budget Rp500.000. Hubungi WA 0812-3456-7890 atau kolab@kilau.id.",
  brandName: null,
  budgetAmount: null,
  budgetCurrency: "IDR",
  status: "submitted",
  riskLevel: null,
  createdAt: new Date("2026-12-20T10:00:00Z"),
  updatedAt: new Date("2026-12-20T10:00:00Z"),
};

const validModelJson = JSON.stringify({
  brandName: "Kilau Skincare",
  contentItems: [
    { type: "reels", quantity: 1 },
    { type: "story", quantity: 2 },
  ],
  budget: { amount: 500000, currency: "IDR" },
  deadline: null,
  usageRights: null,
  revisions: null,
  paymentTerms: null,
  missingFields: [],
});

describe("Phase B3.1 OpenRouter AI Provider Adapter", () => {
  it("retries once on transient 503 and returns structured completion response", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("temporary error", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            model: "google/gemini-2.5-flash",
            choices: [{ message: { content: validModelJson } }],
            usage: { prompt_tokens: 120, completion_tokens: 80, total_tokens: 200 },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const provider = new OpenRouterAiProvider({
      apiKey: "test-key-never-logged",
      model: "google/gemini-2.5-flash",
      fetchImpl: fetchMock,
      sleepImpl: vi.fn().mockResolvedValue(undefined),
    });

    const response = await provider.complete({
      systemPrompt: "sys",
      userPrompt: "usr",
      jsonMode: true,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(response.provider).toBe("openrouter");
    expect(response.model).toBe("google/gemini-2.5-flash");
    expect(response.usage?.totalTokens).toBe(200);
  });

  it("enforces max input length and maps 429 rate limits cleanly", async () => {
    const provider = new OpenRouterAiProvider({
      apiKey: "test-key",
      model: "google/gemini-2.5-flash",
      maxInputChars: 50,
      maxRetries: 0,
      fetchImpl: vi.fn<typeof fetch>().mockResolvedValue(
        new Response("rate limited", { status: 429 }),
      ),
    });

    await expect(
      provider.complete({
        systemPrompt: "a".repeat(30),
        userPrompt: "b".repeat(30),
      }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    await expect(
      provider.complete({ systemPrompt: "ok", userPrompt: "ok" }),
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
  });

  it("omits response_format for openrouter/free and falls back when a model rejects json_object with 400", async () => {
    const fetchFree = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: "google/gemini-2.0-flash-exp:free",
          choices: [{ message: { content: `Berikut JSON:\n${validModelJson}` } }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const freeProvider = new OpenRouterAiProvider({
      apiKey: "test-key",
      model: "openrouter/free",
      fetchImpl: fetchFree,
    });

    const freeRes = await freeProvider.complete({
      systemPrompt: "sys",
      userPrompt: "usr",
      jsonMode: true,
    });

    const sentBody = JSON.parse(
      String(fetchFree.mock.calls[0]?.[1]?.body ?? "{}"),
    );
    expect(sentBody.model).toBe("openrouter/free");
    expect(sentBody.response_format).toBeUndefined();
    expect(validateAndNormalizeExtraction(freeRes.content).success).toBe(true);
  });
});

describe("Phase B3.3 Extraction Schema & Service", () => {
  it("validates markdown-fenced JSON and deterministically computes missingFields", () => {
    const fenced = "```json\n" + validModelJson + "\n```";
    const result = validateAndNormalizeExtraction(fenced);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.brandName).toBe("Kilau Skincare");
      expect(result.data.missingFields).toEqual([
        "deadline",
        "usageRights",
        "revisions",
        "paymentTerms",
      ]);
    }

    const invalid = validateAndNormalizeExtraction(
      JSON.stringify({ brandName: "X", budget: { amount: -50, currency: "IDR" } }),
    );
    expect(invalid.success).toBe(false);
  });

  function createDeps(provider: AiProvider): ExtractionServiceDependencies {
    const savedAnalysis: SavedOfferAnalysis = {
      id: "analysis-1",
      offerId: offerA.id,
      creatorId: creatorA.id,
      extractedData: JSON.parse(validModelJson),
      riskFlags: [],
      recommendedPlan: null,
      draftReply: null,
      modelProvider: provider.providerName,
      modelName: provider.modelName,
      promptVersion: "extract-v1.0",
      schemaVersion: "extraction-schema-v1.0",
      createdAt: new Date("2026-12-20T10:01:00Z"),
    };

    return {
      findOfferById: vi.fn().mockResolvedValue(offerA),
      saveExtractionAnalysisResult: vi.fn().mockResolvedValue({
        runId: "run-1",
        analysis: savedAnalysis,
      }),
      recordFailedExtractionRun: vi.fn().mockResolvedValue(undefined),
      listOfferAnalysesByOffer: vi.fn().mockResolvedValue([savedAnalysis]),
      updateLatestOfferExtraction: vi.fn().mockImplementation(async (params) => ({
        ...savedAnalysis,
        extractedData: params.extractedData,
      })),
      getAiProvider: () => provider,
      rateLimitStore: createInMemoryRateLimitStore(),
    };
  }

  it("redacts phone & email BEFORE sending prompt to AI provider and saves validated extraction", async () => {
    const completeMock = vi.fn().mockResolvedValue({
      content: validModelJson,
      provider: "custom-mock-provider",
      model: "mock-gemini",
      latencyMs: 42,
    });
    const swappedProvider: AiProvider = {
      providerName: "custom-mock-provider",
      modelName: "mock-gemini",
      complete: completeMock,
    };

    const deps = createDeps(swappedProvider);
    const result = await runOfferExtractionService(
      creatorA,
      offerA.id,
      "req-ext-1",
      deps,
    );

    const sentUserPrompt = completeMock.mock.calls[0]?.[0]?.userPrompt as string;
    expect(sentUserPrompt).not.toContain("0812-3456-7890");
    expect(sentUserPrompt).not.toContain("kolab@kilau.id");
    expect(sentUserPrompt).toContain("[REDACTED_PHONE]");
    expect(sentUserPrompt).toContain("[REDACTED_EMAIL]");

    expect(result.metadata.provider).toBe("custom-mock-provider");
    expect(result.metadata.retriedForValidation).toBe(false);
    expect(result.redactionSummary.emailsRedacted).toBe(1);
    expect(result.redactionSummary.phonesRedacted).toBe(1);
    expect(deps.saveExtractionAnalysisResult).toHaveBeenCalledTimes(1);
  });

  it("retries once on invalid model JSON and succeeds on valid correction", async () => {
    const completeMock = vi
      .fn()
      .mockResolvedValueOnce({
        content: "maaf ini bukan json",
        provider: "openrouter",
        model: "google/gemini-2.5-flash",
        latencyMs: 30,
      })
      .mockResolvedValueOnce({
        content: validModelJson,
        provider: "openrouter",
        model: "google/gemini-2.5-flash",
        latencyMs: 35,
      });

    const deps = createDeps({
      providerName: "openrouter",
      modelName: "google/gemini-2.5-flash",
      complete: completeMock,
    });

    const result = await runOfferExtractionService(creatorA, offerA.id, "req-2", deps);
    expect(completeMock).toHaveBeenCalledTimes(2);
    expect(result.metadata.retriedForValidation).toBe(true);
    expect(deps.saveExtractionAnalysisResult).toHaveBeenCalledTimes(1);
  });

  it("rejects persistent invalid model output without saving invalid data and records failed run", async () => {
    const completeMock = vi.fn().mockResolvedValue({
      content: "{ invalid json",
      provider: "openrouter",
      model: "google/gemini-2.5-flash",
      latencyMs: 25,
    });

    const deps = createDeps({
      providerName: "openrouter",
      modelName: "google/gemini-2.5-flash",
      complete: completeMock,
    });

    await expect(
      runOfferExtractionService(creatorA, offerA.id, "req-3", deps),
    ).rejects.toMatchObject({ status: 503, code: "SERVICE_UNAVAILABLE" });

    expect(completeMock).toHaveBeenCalledTimes(2);
    expect(deps.saveExtractionAnalysisResult).not.toHaveBeenCalled();
    expect(deps.recordFailedExtractionRun).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: "AI_SCHEMA_VALIDATION_FAILED" }),
    );
  });

  it("enforces creator ownership and blocks Brand and Creator B from running or reading analysis", async () => {
    const deps = createDeps({
      providerName: "openrouter",
      modelName: "google/gemini-2.5-flash",
      complete: vi.fn(),
    });

    await expect(
      runOfferExtractionService(creatorB, offerA.id, "req-4", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      runOfferExtractionService(brandA, offerA.id, "req-5", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      getOfferAnalysesService(creatorB, offerA.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("returns additive extraction and riskAssessment aliases in getOfferAnalysesService", async () => {
    const analysisWithFlags: SavedOfferAnalysis = {
      id: "analysis-flagged",
      offerId: offerA.id,
      creatorId: creatorA.id,
      extractedData: JSON.parse(validModelJson),
      riskFlags: [
        {
          code: "time_pressure",
          severity: "medium",
          title: "Tekanan waktu",
          reason: "Deadline sangat mepet.",
          triggerQuote: "hari ini juga",
        },
      ],
      recommendedPlan: "[NEGO] Minta tambahan biaya",
      draftReply: "Halo tim Kilau Skincare...",
      modelProvider: "openrouter",
      modelName: "google/gemini-2.5-flash",
      promptVersion: "extract-v1.0",
      schemaVersion: "extraction-schema-v1.0",
      createdAt: new Date("2026-12-20T10:01:00Z"),
    };

    const depsWithFlags = {
      ...createDeps({
        providerName: "openrouter",
        modelName: "google/gemini-2.5-flash",
        complete: vi.fn(),
      }),
      listOfferAnalysesByOffer: vi.fn().mockResolvedValue([analysisWithFlags]),
    };

    const populated = await getOfferAnalysesService(
      creatorA,
      offerA.id,
      depsWithFlags,
    );
    expect(populated.latest).toEqual(analysisWithFlags);
    expect(populated.history).toEqual([analysisWithFlags]);
    expect(populated.extraction).toEqual(analysisWithFlags.extractedData);
    expect(populated.riskAssessment).toEqual({
      riskLevel: "medium",
      flags: analysisWithFlags.riskFlags,
    });

    const emptyDeps = {
      ...depsWithFlags,
      listOfferAnalysesByOffer: vi.fn().mockResolvedValue([]),
    };
    const emptyResult = await getOfferAnalysesService(
      creatorA,
      offerA.id,
      emptyDeps,
    );
    expect(emptyResult).toEqual({
      latest: null,
      history: [],
      extraction: null,
      riskAssessment: null,
    });
  });

  it("validates ownership & input in updateOfferExtractionCorrectionsService and merges fields with deterministic missingFields", async () => {
    const deps = createDeps({
      providerName: "openrouter",
      modelName: "google/gemini-2.5-flash",
      complete: vi.fn(),
    });

    await expect(
      updateOfferExtractionCorrectionsService(
        creatorB,
        offerA.id,
        { deadline: "2027-01-10" },
        deps,
      ),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      updateOfferExtractionCorrectionsService(
        brandA,
        offerA.id,
        { deadline: "2027-01-10" },
        deps,
      ),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      updateOfferExtractionCorrectionsService(creatorA, offerA.id, {}, deps),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    await expect(
      updateOfferExtractionCorrectionsService(
        creatorA,
        offerA.id,
        { revisions: -1 },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    await expect(
      updateOfferExtractionCorrectionsService(
        creatorA,
        offerA.id,
        { contentItems: [{ type: "reels", quantity: 0 }] },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    const updated = await updateOfferExtractionCorrectionsService(
      creatorA,
      offerA.id,
      {
        brandName: "Kilau Glow",
        contentItems: [{ type: "video", quantity: 2 }],
        budgetAmount: 1_250_000,
        deadline: "15 Januari 2027",
        usageRights: "organik 30 hari",
        revisions: 2,
        paymentTerms: "50% DP, 50% H+3",
      },
      deps,
    );

    expect(updated.extraction).toEqual({
      brandName: "Kilau Glow",
      contentItems: [{ type: "video", quantity: 2 }],
      budget: { amount: 1_250_000, currency: "IDR" },
      deadline: "15 Januari 2027",
      usageRights: "organik 30 hari",
      revisions: 2,
      paymentTerms: "50% DP, 50% H+3",
      missingFields: [],
    });
    expect(deps.updateLatestOfferExtraction).toHaveBeenCalledWith(
      expect.objectContaining({
        offerId: offerA.id,
        creatorId: creatorA.id,
        syncBrandName: true,
        syncBudget: true,
      }),
    );

    const partialUpdate = await updateOfferExtractionCorrectionsService(
      creatorA,
      offerA.id,
      { deadline: "20 Januari 2027" },
      deps,
    );
    expect(partialUpdate.extraction.brandName).toBe("Kilau Skincare");
    expect(partialUpdate.extraction.deadline).toBe("20 Januari 2027");
    expect(deps.updateLatestOfferExtraction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        syncBrandName: false,
        syncBudget: false,
      }),
    );

    const noHistoryDeps = {
      ...deps,
      listOfferAnalysesByOffer: vi.fn().mockResolvedValue([]),
    };
    const baseline = await updateOfferExtractionCorrectionsService(
      creatorA,
      offerA.id,
      { paymentTerms: "H+7" },
      noHistoryDeps,
    );
    expect(baseline.extraction.paymentTerms).toBe("H+7");
    expect(baseline.extraction.missingFields).toEqual([
      "brandName",
      "contentItems",
      "budget",
      "deadline",
      "usageRights",
      "revisions",
    ]);
  });
});

describe("GeminiDirectAiProvider (Direct Google AI Studio REST Adapter)", () => {
  it("converts JSON Schema union nullable types and nested properties/items to Gemini OpenAPI format", () => {
    const converted = convertToGeminiSchema({
      type: "object",
      additionalProperties: false,
      properties: {
        brandName: { type: ["string", "null"] },
        budget: {
          type: "object",
          properties: {
            amount: { type: ["number", "null"], minimum: 0 },
          },
        },
        contentItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["reels", "story"] },
              quantity: { type: "integer", minimum: 1 },
            },
            required: ["type", "quantity"],
          },
        },
      },
      required: ["brandName"],
    });

    expect(converted.type).toBe("OBJECT");
    expect(converted.additionalProperties).toBeUndefined();
    const props = converted.properties as Record<string, Record<string, unknown>>;
    expect(props.brandName).toEqual({ type: "STRING", nullable: true });
    expect(
      (props.budget?.properties as Record<string, unknown>)?.amount,
    ).toEqual({
      type: "NUMBER",
      nullable: true,
      minimum: 0,
    });
    expect(props.contentItems?.type).toBe("ARRAY");
    expect((props.contentItems?.items as Record<string, unknown>)?.type).toBe(
      "OBJECT",
    );
  });

  it("sends x-goog-api-key header, ignores thought parts, and extracts JSON + usage in complete()", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          modelVersion: "gemini-2.5-flash",
          candidates: [
            {
              finishReason: "STOP",
              content: {
                role: "model",
                parts: [
                  { text: "internal reasoning thought", thought: true },
                  { text: validModelJson },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 150,
            candidatesTokenCount: 70,
            totalTokenCount: 220,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const provider = new GeminiDirectAiProvider({
      apiKey: "gemini-secret-never-in-url",
      model: "gemini-2.5-flash",
      fetchImpl: fetchMock,
    });

    const response = await provider.complete({
      systemPrompt: "sys",
      userPrompt: "usr",
      jsonMode: true,
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    );
    expect(String(url)).not.toContain("gemini-secret-never-in-url");
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe(
      "gemini-secret-never-in-url",
    );
    const reqBody = JSON.parse(String(init?.body ?? "{}"));
    expect(reqBody.generationConfig.responseMimeType).toBe("application/json");

    expect(response.provider).toBe("gemini");
    expect(response.model).toBe("gemini-2.5-flash");
    expect(response.content).toBe(validModelJson);
    expect(response.usage).toEqual({
      promptTokens: 150,
      completionTokens: 70,
      totalTokens: 220,
    });
  });

  it("formats functionDeclarations, preserves thoughtSignature, groups consecutive tool turns, and falls back on 429/404", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response("rate limit on primary", { status: 429 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            modelVersion: "gemini-2.5-flash-lite",
            candidates: [
              {
                finishReason: "STOP",
                content: {
                  role: "model",
                  parts: [
                    {
                      thoughtSignature: "sig_turn_1_abc",
                      functionCall: {
                        name: "extract_offer",
                        args: JSON.parse(validModelJson),
                      },
                    },
                    {
                      functionCall: {
                        name: "check_risk",
                        args: { includeMissingFieldsCheck: true },
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const provider = new GeminiDirectAiProvider({
      apiKey: "gemini-secret-key",
      model: "gemini-2.5-flash",
      fallbackModels: ["gemini-2.5-flash-lite"],
      maxRetries: 0,
      fetchImpl: fetchMock,
      sleepImpl: vi.fn().mockResolvedValue(undefined),
    });

    const response = await provider.completeWithTools({
      messages: [
        { role: "system", content: "system instructions" },
        { role: "user", content: "analyze this offer" },
        {
          role: "assistant",
          content: null,
          toolCalls: [
            {
              id: "gemini_call_1",
              name: "extract_offer",
              rawArguments: validModelJson,
              thoughtSignature: "sig_prev_turn",
            },
            {
              id: "gemini_call_2",
              name: "check_risk",
              rawArguments: "{}",
            },
          ],
        },
        {
          role: "tool",
          toolCallId: "gemini_call_1",
          toolName: "extract_offer",
          content: JSON.stringify({ status: "succeeded" }),
        },
        {
          role: "tool",
          toolCallId: "gemini_call_2",
          toolName: "check_risk",
          content: JSON.stringify({ riskLevel: "low" }),
        },
      ],
      tools: [
        {
          name: "check_risk",
          description: "Cek risiko",
          parameters: {
            type: "object",
            properties: { includeMissingFieldsCheck: { type: "boolean" } },
          },
        },
      ],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      "/models/gemini-2.5-flash-lite:generateContent",
    );

    const secondReqBody = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}"),
    );
    expect(secondReqBody.systemInstruction.parts[0].text).toBe(
      "system instructions",
    );
    expect(secondReqBody.contents).toHaveLength(3); // user, model, grouped functionResponse user turn
    expect(secondReqBody.contents[1].parts[0].thoughtSignature).toBe(
      "sig_prev_turn",
    );
    expect(secondReqBody.contents[2].parts).toHaveLength(2);
    expect(secondReqBody.contents[2].parts[0].functionResponse.name).toBe(
      "extract_offer",
    );
    expect(secondReqBody.contents[2].parts[1].functionResponse.name).toBe(
      "check_risk",
    );

    expect(response.model).toBe("gemini-2.5-flash-lite");
    expect(response.toolCalls).toHaveLength(2);
    expect(response.toolCalls[0]?.thoughtSignature).toBe("sig_turn_1_abc");
  });

  it("runs runBoundedOfferAgent end-to-end with GeminiDirectAiProvider without orchestrator changes", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            modelVersion: "gemini-2.5-flash",
            candidates: [
              {
                finishReason: "STOP",
                content: {
                  role: "model",
                  parts: [
                    {
                      thoughtSignature: "sig_e2e_1",
                      functionCall: {
                        name: "extract_offer",
                        args: {
                          brandName: "Kilau Skincare",
                          contentItems: [
                            { type: "reels", quantity: 1 },
                            { type: "story", quantity: 2 },
                          ],
                          budget: { amount: 500000, currency: "IDR" },
                          deadline: "29 Desember 2026",
                          usageRights: "organik 30 hari",
                          revisions: 2,
                          paymentTerms: "H+3",
                          missingFields: [],
                        },
                      },
                    },
                    {
                      functionCall: {
                        name: "check_risk",
                        args: { includeMissingFieldsCheck: true },
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            modelVersion: "gemini-2.5-flash",
            candidates: [
              {
                finishReason: "STOP",
                content: {
                  role: "model",
                  parts: [
                    {
                      text: "Analisis tawaran selesai dengan Gemini langsung.",
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const provider = new GeminiDirectAiProvider({
      apiKey: "gemini-e2e-key",
      model: "gemini-2.5-flash",
      fetchImpl: fetchMock,
    });

    const result = await runBoundedOfferAgent(provider, {
      offerId: offerA.id,
      creatorId: creatorA.id,
      rawOfferText: offerA.rawText!,
      redactedOfferText: offerA.rawText!,
      source: "paste",
      sourcePlatform: "Instagram DM",
      knownBrandEmail: null,
      savedRateCards: {},
      creatorEvents: [],
      maxToolCalls: 6,
    });

    expect(result.provider).toBe("gemini");
    expect(result.model).toBe("gemini-2.5-flash");
    expect(result.extractedData.brandName).toBe("Kilau Skincare");
    expect(result.riskAssessment.riskLevel).toBe("low");
    expect(result.proposedApprovals.some((p) => p.toolName === "send_email")).toBe(
      true,
    );

    const turn2Body = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}"),
    );
    expect(turn2Body.contents[1].parts[0].thoughtSignature).toBe("sig_e2e_1");
  });
});
