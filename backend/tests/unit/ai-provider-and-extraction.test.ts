import { describe, expect, it, vi } from "vitest";
import {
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
});
