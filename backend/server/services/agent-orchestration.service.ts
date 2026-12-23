
import "server-only";

import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { AppError } from "@/lib/api/response";
import { createConfiguredAiProvider } from "@/server/ai/provider";
import { getDb } from "@/server/db/client";
import {
  agentRuns,
  auditLogs,
  offerAnalyses,
  offers,
} from "@/server/db/schema";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import { assertRole } from "@/server/policies/rbac";

const AGENT_PROMPT_VERSION = "agent-orchestration-v1";

const AgentResultSchema = z.object({
  riskLevel: z.enum(["low", "medium", "high"]),
  summary: z.string().trim().min(1).max(3000),
  recommendations: z.array(z.string().trim().min(1).max(500)).max(8),
  suggestedReply: z.string().trim().max(3000).nullable(),
}).strict();

export type AgentResult = z.infer<typeof AgentResultSchema>;

function parseOfferId(value: string): string {
  const parsed = z.string().uuid().safeParse(value);

  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  return parsed.data;
}

export async function runAgentOrchestrationService(params: {
  actor: AuthenticatedActor;
  offerId: string;
  requestId?: string;
}): Promise<{
  runId: string;
  result: AgentResult;
  provider: string;
  model: string;
  latencyMs: number;
}> {
  assertRole(params.actor, ["creator"]);

  if (params.actor.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Akun Anda sedang dinonaktifkan.",
      status: 403,
    });
  }

  const offerId = parseOfferId(params.offerId);
  const db = getDb();

  const [offer] = await db
    .select()
    .from(offers)
    .where(
      and(
        eq(offers.id, offerId),
        eq(offers.creatorId, params.actor.id),
      ),
    )
    .limit(1);

  if (!offer) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  const [analysis] = await db
    .select()
    .from(offerAnalyses)
    .where(
      and(
        eq(offerAnalyses.offerId, offerId),
        eq(offerAnalyses.creatorId, params.actor.id),
      ),
    )
    .orderBy(desc(offerAnalyses.createdAt))
    .limit(1);

  if (!analysis) {
    throw new AppError({
      code: "CONFLICT",
      message: "Tawaran harus dianalisis terlebih dahulu.",
      status: 409,
    });
  }

  const extractedData = analysis.extractedData;

  const provider = createConfiguredAiProvider();

  const run = await db
    .insert(agentRuns)
    .values({
      offerId,
      creatorId: params.actor.id,
      status: "running",
      provider: provider.providerName,
      model: provider.modelName,
      promptVersion: AGENT_PROMPT_VERSION,
      toolCallCount: 0,
    })
    .returning({ id: agentRuns.id });

  const runId = run[0]?.id;

  if (!runId) {
    throw new AppError({
      code: "INTERNAL_ERROR",
      message: "Gagal membuat catatan proses agent.",
      status: 500,
    });
  }

  try {
    const completion = await provider.complete({
      systemPrompt: [
        "Kamu adalah AI assistant untuk platform CekEndorse.",
        "Tugasmu menganalisis tawaran endorsement untuk membantu kreator.",
        "Jangan mengarang fakta yang tidak ada pada data.",
        "Identifikasi risiko kontrak, pembayaran, deadline, dan hak penggunaan konten.",
        "Jangan mengklaim telah mengirim email, menyimpan deal, atau membuat reminder.",
        "Jangan menjalankan aksi eksternal.",
        "Berikan jawaban hanya dalam JSON sesuai schema yang diminta.",
      ].join("\n"),
      userPrompt: [
        "Analisis data tawaran endorsement berikut.",
        "Berikan riskLevel, summary, recommendations, dan suggestedReply.",
        "Gunakan bahasa Indonesia yang jelas.",
        "",
        JSON.stringify({
          offer: {
            source: offer.source,
            sourcePlatform: offer.sourcePlatform,
            brandName: offer.brandName,
            budgetAmount: offer.budgetAmount,
            budgetCurrency: offer.budgetCurrency,
            status: offer.status,
          },
          extraction: extractedData,
          riskFlags: analysis.riskFlags,
          previousRecommendation: analysis.recommendedPlan,
        }),
      ].join("\n"),
      maxOutputTokens: 1200,
      temperature: 0.1,
      jsonMode: true,
      requestId: params.requestId,
    });

    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(completion.content);
    } catch {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message: "Respons agent bukan JSON yang valid.",
        status: 503,
      });
    }

    const validated = AgentResultSchema.safeParse(parsedJson);

    if (!validated.success) {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message: "Format hasil analisis agent tidak valid.",
        status: 503,
      });
    }

    const result = validated.data;

    await db.transaction(async (tx) => {
      await tx
        .update(agentRuns)
        .set({
          status: "succeeded",
          riskLevel: result.riskLevel,
          finishedAt: new Date(),
        })
        .where(eq(agentRuns.id, runId));

      await tx.insert(auditLogs).values({
        actorId: params.actor.id,
        actorRole: "creator",
        entityType: "agent_run",
        entityId: runId,
        action: "agent.analysis_completed",
        outcome: "success",
        requestId: params.requestId,
        metadata: {
          offerId,
          riskLevel: result.riskLevel,
          provider: completion.provider,
          model: completion.model,
          latencyMs: completion.latencyMs,
        },
      });
    });

    return {
      runId,
      result,
      provider: completion.provider,
      model: completion.model,
      latencyMs: completion.latencyMs,
    };
  } catch (error) {
    await db
      .update(agentRuns)
      .set({
        status: "failed",
        errorCode:
          error instanceof AppError ? error.code : "AGENT_EXECUTION_FAILED",
        finishedAt: new Date(),
      })
      .where(eq(agentRuns.id, runId));

    throw error;
  }
}
