import "server-only";
import { AppError } from "@/lib/api/response";
import { uuidParamSchema } from "@/lib/validations/offers";
import {
  CreateReminderToolInputSchema,
  SaveDealToolInputSchema,
  SendEmailToolInputSchema,
} from "@/server/ai/tool-registry";
import {
  createConfiguredEmailProvider,
  type EmailProvider,
} from "@/server/email/resend";
import {
  assertCanDecideApproval,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import { getToolPolicy, isAllowedTool } from "@/server/policies/tool-tiers";
import {
  claimApprovalForExecution,
  findApprovalById,
  markApprovalExecutionFailed,
  markApprovalExecutionSucceeded,
  markApprovalExpiredRecord,
  persistApprovedBrandReply,
  persistApprovedDeal,
  persistApprovedReminder,
  type ApprovalRecord,
} from "@/server/repositories/approval.repository";
import { findOfferById } from "@/server/repositories/offer.repository";
import { verifyPayloadHash } from "@/server/security/payload-hash";

export interface ApprovalExecutionDependencies {
  findApprovalById: typeof findApprovalById;
  findOfferById: typeof findOfferById;
  claimApprovalForExecution: typeof claimApprovalForExecution;
  markApprovalExpiredRecord: typeof markApprovalExpiredRecord;
  markApprovalExecutionSucceeded: typeof markApprovalExecutionSucceeded;
  markApprovalExecutionFailed: typeof markApprovalExecutionFailed;
  persistApprovedDeal: typeof persistApprovedDeal;
  persistApprovedReminder: typeof persistApprovedReminder;
  persistApprovedBrandReply: typeof persistApprovedBrandReply;
  getEmailProvider: () => EmailProvider;
}

const defaultDeps: ApprovalExecutionDependencies = {
  findApprovalById,
  findOfferById,
  claimApprovalForExecution,
  markApprovalExpiredRecord,
  markApprovalExecutionSucceeded,
  markApprovalExecutionFailed,
  persistApprovedDeal,
  persistApprovedReminder,
  persistApprovedBrandReply,
  getEmailProvider: createConfiguredEmailProvider,
};

export interface ApprovalExecutionOutput {
  approval: ApprovalRecord;
  deduplicated: boolean;
  executionRef: string;
  sideEffects: {
    dealId?: string;
    eventId?: string;
    jobId?: string;
    messageId?: string;
    emailProviderMessageId?: string | null;
    emailRecipient?: string | null;
  };
}

/**
 * Separated Safe Execution Service (Phase B7.3 & B8, Architecture Section 8).
 *
 * SECURITY GATE INVARIANTS:
 * 1. Completely separated from AI model orchestration.
 * 2. Re-verifies creator ownership, tool allowlist & tier from backend policy.
 * 3. Re-verifies approval status === 'approved', expiry, and canonical payloadHash.
 * 4. Uses atomic DB claim (`approved` -> `executing`) so double-click/replay
 *    NEVER triggers duplicate emails, deals, or reminders.
 * 5. Never marks `send_email` succeeded before provider accepts delivery.
 */
export async function executeApprovedActionService(
  actor: AuthenticatedActor | null | undefined,
  rawApprovalId: string,
  idempotencyKey: string | null | undefined,
  requestId?: string,
  deps: ApprovalExecutionDependencies = defaultDeps,
  now = new Date(),
): Promise<ApprovalExecutionOutput> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawApprovalId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID persetujuan tidak valid.",
      status: 400,
    });
  }

  const trimmedKey = idempotencyKey?.trim();
  if (!trimmedKey || trimmedKey.length < 8 || trimmedKey.length > 128) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Header Idempotency-Key wajib diisi (8–128 karakter).",
      status: 400,
    });
  }

  const approval = await deps.findApprovalById(parsedId.data);
  if (!approval) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data persetujuan tidak ditemukan.",
      status: 404,
    });
  }

  assertCanDecideApproval(actor, approval);

  // Verify tool is in backend allowlist and truly Tier 1/2
  if (!isAllowedTool(approval.toolName)) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Tool tidak terdaftar dalam allowlist backend.",
      status: 403,
    });
  }
  const policy = getToolPolicy(approval.toolName);
  if (!policy.requiresApproval || policy.tier !== approval.toolTier) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Ketidakcocokan kebijakan tier tool pada persetujuan.",
      status: 403,
    });
  }

  // Idempotent replay: already succeeded -> return previous reference without re-executing
  if (approval.status === "succeeded") {
    return {
      approval,
      deduplicated: true,
      executionRef: approval.executionRef ?? `executed:${approval.id}`,
      sideEffects: {},
    };
  }

  if (approval.status === "executing") {
    throw new AppError({
      code: "CONFLICT",
      message: "Aksi ini sedang dieksekusi. Mohon tunggu hingga selesai.",
      status: 409,
    });
  }

  if (approval.status !== "approved") {
    throw new AppError({
      code: "CONFLICT",
      message: `Aksi berstatus '${approval.status}' tidak dapat dieksekusi tanpa persetujuan aktif.`,
      status: 409,
    });
  }

  if (approval.expiresAt.getTime() <= now.getTime()) {
    await deps.markApprovalExpiredRecord({
      approvalId: approval.id,
      creatorId: actor.id,
      payloadHash: approval.payloadHash,
    });
    throw new AppError({
      code: "CONFLICT",
      message: "Persetujuan sudah kedaluwarsa dan tidak dapat dieksekusi.",
      status: 409,
    });
  }

  // Payload integrity check: stored snapshot MUST match approved hash
  if (!verifyPayloadHash(approval.payloadSnapshot, approval.payloadHash)) {
    throw new AppError({
      code: "PRECONDITION_FAILED",
      message:
        "Integritas payload persetujuan gagal diverifikasi (payload_hash mismatch). Eksekusi dibatalkan.",
      status: 412,
    });
  }

  const offer = await deps.findOfferById(approval.offerId);
  if (!offer || offer.creatorId !== actor.id) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran terkait tidak ditemukan atau bukan milik Anda.",
      status: 404,
    });
  }

  // Atomic DB claim: only ONE concurrent caller can transition approved -> executing
  const claimed = await deps.claimApprovalForExecution({
    approvalId: approval.id,
    creatorId: actor.id,
    expectedPayloadHash: approval.payloadHash,
    now,
  });

  if (!claimed) {
    const latest = await deps.findApprovalById(approval.id);
    if (latest && latest.status === "succeeded") {
      return {
        approval: latest,
        deduplicated: true,
        executionRef: latest.executionRef ?? `executed:${latest.id}`,
        sideEffects: {},
      };
    }
    throw new AppError({
      code: "CONFLICT",
      message:
        "Persetujuan sedang dieksekusi oleh permintaan lain atau statusnya telah berubah.",
      status: 409,
    });
  }

  const payloadWithoutOfferId = { ...claimed.payloadSnapshot };
  delete payloadWithoutOfferId.offerId;

  try {
    let executionRef = "";
    const sideEffects: ApprovalExecutionOutput["sideEffects"] = {};

    if (approval.toolName === "save_deal") {
      const parsed = SaveDealToolInputSchema.safeParse(payloadWithoutOfferId);
      if (!parsed.success) {
        throw new AppError({
          code: "VALIDATION_ERROR",
          message: "Payload save_deal tidak valid saat eksekusi.",
          status: 400,
        });
      }
      const { dealId } = await deps.persistApprovedDeal({
        offerId: offer.id,
        creatorId: actor.id,
        brandId: offer.brandId,
        payload: parsed.data,
      });
      executionRef = `deal:${dealId}`;
      sideEffects.dealId = dealId;
    } else if (approval.toolName === "create_reminder") {
      const parsed = CreateReminderToolInputSchema.safeParse(payloadWithoutOfferId);
      if (!parsed.success) {
        throw new AppError({
          code: "VALIDATION_ERROR",
          message: "Payload create_reminder tidak valid saat eksekusi.",
          status: 400,
        });
      }
      const { eventId, jobId } = await deps.persistApprovedReminder({
        offerId: offer.id,
        creatorId: actor.id,
        approvalId: claimed.id,
        payload: parsed.data,
      });
      executionRef = `event:${eventId}`;
      sideEffects.eventId = eventId;
      sideEffects.jobId = jobId;
    } else if (approval.toolName === "send_email") {
      const parsed = SendEmailToolInputSchema.safeParse(payloadWithoutOfferId);
      if (!parsed.success) {
        throw new AppError({
          code: "VALIDATION_ERROR",
          message: "Payload send_email tidak valid saat eksekusi.",
          status: 400,
        });
      }

      // Send external email FIRST when recipientEmail is present so we NEVER
      // mark succeeded if the email provider rejects or fails delivery.
      let emailProviderMessageId: string | null = null;
      if (parsed.data.recipientEmail) {
        const emailProvider = deps.getEmailProvider();
        const sent = await emailProvider.sendEmail({
          to: parsed.data.recipientEmail,
          subject: parsed.data.subject,
          text: parsed.data.body,
          idempotencyKey: `cekendorse-approval-${claimed.id}`,
        });
        emailProviderMessageId = sent.providerMessageId;
        sideEffects.emailProviderMessageId = sent.providerMessageId;
        sideEffects.emailRecipient = sent.recipient;
      }

      let messageId: string | undefined;
      if (parsed.data.publishToBrandPortal) {
        const published = await deps.persistApprovedBrandReply({
          offerId: offer.id,
          creatorId: actor.id,
          approvalId: claimed.id,
          body: parsed.data.body,
        });
        messageId = published.messageId;
        sideEffects.messageId = messageId;
      }

      executionRef = emailProviderMessageId
        ? `email:${emailProviderMessageId}`
        : `portal_message:${messageId ?? claimed.id}`;
    } else {
      throw new AppError({
        code: "FORBIDDEN",
        message: `Eksekusi tool '${approval.toolName}' tidak didukung.`,
        status: 403,
      });
    }

    const finalApproval = await deps.markApprovalExecutionSucceeded({
      approvalId: claimed.id,
      creatorId: actor.id,
      payloadHash: claimed.payloadHash,
      executionRef,
      requestId,
    });

    return {
      approval: finalApproval,
      deduplicated: false,
      executionRef,
      sideEffects,
    };
  } catch (error) {
    const errorCode =
      error instanceof AppError ? error.code : "APPROVAL_EXECUTION_ERROR";
    await deps
      .markApprovalExecutionFailed({
        approvalId: claimed.id,
        creatorId: actor.id,
        payloadHash: claimed.payloadHash,
        errorCode,
        requestId,
      })
      .catch(() => undefined);
    throw error;
  }
}
