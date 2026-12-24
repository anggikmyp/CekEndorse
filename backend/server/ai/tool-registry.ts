import "server-only";
import { z } from "zod";
import type { AiToolDefinition } from "@/server/ai/provider";
import { OfferExtractionSchema } from "@/server/ai/schemas/extraction";
import {
  getToolPolicy,
  isAllowedTool,
  type AllowedToolName,
} from "@/server/policies/tool-tiers";
import { CalculatePriceInputSchema } from "@/server/tools/calculate-price";
import type { ToolTier } from "@/types/domain";

/**
 * Strict Zod input schemas for every allowlisted agent tool (Phase B6.2).
 * Unknown / injected properties are rejected on sensitive Tier 1/2 tools.
 */
export const CheckRiskToolInputSchema = z.object({
  includeMissingFieldsCheck: z.boolean().default(true),
});

export const CheckScheduleToolInputSchema = z.object({
  targetDate: z.string().trim().min(1).max(100).nullable().optional(),
  timezone: z.string().trim().min(3).max(60).default("Asia/Jakarta"),
});

export const DraftReplyToolInputSchema = z.object({
  strategy: z.enum(["accept", "negotiate", "ask_details", "reject"]),
  reasoning: z.string().trim().min(5).max(1500),
  replyBody: z.string().trim().min(10).max(4000),
});

export const SaveDealToolInputSchema = z
  .object({
    finalPrice: z.number().int().min(0).max(1_000_000_000),
    currency: z.string().trim().min(3).max(10).default("IDR"),
    usageRights: z.string().trim().max(500).nullable().default(null),
    revisions: z.number().int().min(0).max(50).default(2),
    publishDate: z.string().trim().max(100).nullable().default(null),
    deadline: z.string().trim().max(100).nullable().default(null),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const CreateReminderToolInputSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    remindAt: z.string().trim().min(4).max(100),
    eventType: z.enum(["reminder", "deadline", "publish"]).default("reminder"),
  })
  .strict();

export const SendEmailToolInputSchema = z
  .object({
    recipientEmail: z.string().trim().email().nullable().default(null),
    subject: z.string().trim().min(3).max(200),
    body: z.string().trim().min(10).max(4000),
    publishToBrandPortal: z.boolean().default(true),
  })
  .strict();

export const TOOL_INPUT_SCHEMAS: Record<AllowedToolName, z.ZodTypeAny> = {
  extract_offer: OfferExtractionSchema,
  check_risk: CheckRiskToolInputSchema,
  calculate_price: CalculatePriceInputSchema,
  check_schedule: CheckScheduleToolInputSchema,
  draft_reply: DraftReplyToolInputSchema,
  save_deal: SaveDealToolInputSchema,
  create_reminder: CreateReminderToolInputSchema,
  send_email: SendEmailToolInputSchema,
};

export type SaveDealToolInput = z.infer<typeof SaveDealToolInputSchema>;
export type CreateReminderToolInput = z.infer<typeof CreateReminderToolInputSchema>;
export type SendEmailToolInput = z.infer<typeof SendEmailToolInputSchema>;
export type DraftReplyToolInput = z.infer<typeof DraftReplyToolInputSchema>;

/**
 * JSON Schema declarations sent to OpenRouter/Gemini function calling.
 * Notice: delete_account, raw SQL, and URL fetching are intentionally ABSENT.
 */
export const AGENT_TOOL_DEFINITIONS: readonly AiToolDefinition[] = [
  {
    name: "extract_offer",
    description:
      "Ekstrak informasi terstruktur dari teks tawaran endorsement. Gunakan null untuk field yang tidak disebutkan secara eksplisit (jangan menebak).",
    parameters: {
      type: "object",
      properties: {
        brandName: { type: ["string", "null"] },
        contentItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["reels", "story", "feed", "video", "other"],
              },
              quantity: { type: "integer", minimum: 1 },
            },
            required: ["type", "quantity"],
          },
        },
        budget: {
          type: "object",
          properties: {
            amount: { type: ["number", "null"], minimum: 0 },
            currency: { type: "string" },
          },
          required: ["amount", "currency"],
        },
        deadline: { type: ["string", "null"] },
        usageRights: { type: ["string", "null"] },
        revisions: { type: ["integer", "null"], minimum: 0 },
        paymentTerms: { type: ["string", "null"] },
        missingFields: { type: "array", items: { type: "string" } },
      },
      required: [
        "brandName",
        "contentItems",
        "budget",
        "deadline",
        "usageRights",
        "revisions",
        "paymentTerms",
      ],
    },
  },
  {
    name: "check_risk",
    description:
      "Jalankan pemeriksaan tanda bahaya deterministik pada teks tawaran dan alamat tautan secara statis (tanpa membuka tautan).",
    parameters: {
      type: "object",
      properties: {
        includeMissingFieldsCheck: { type: "boolean" },
      },
    },
  },
  {
    name: "calculate_price",
    description:
      "Hitung usulan harga endorsement secara deterministik menggunakan rumus backend PRD 9.3 dan rate card kreator (jika ada).",
    parameters: {
      type: "object",
      properties: {
        contentItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["reels", "story", "feed", "video", "other"],
              },
              quantity: { type: "integer", minimum: 1 },
            },
            required: ["type", "quantity"],
          },
        },
        difficultyFactor: { type: "number", minimum: 0, maximum: 2 },
        usageRightsTier: {
          type: "string",
          enum: ["organic_only", "paid_ads_30d", "paid_ads_90d", "perpetual"],
        },
        exclusivityFee: { type: "number", minimum: 0 },
        requestedRevisions: { type: "integer", minimum: 0 },
        offeredBudget: { type: ["number", "null"], minimum: 0 },
        currency: { type: "string" },
      },
      required: ["contentItems"],
    },
  },
  {
    name: "check_schedule",
    description:
      "Periksa apakah tanggal tayang atau tenggat bentrok dengan jadwal kalender kreator, lalu usulkan tanggal kosong terdekat.",
    parameters: {
      type: "object",
      properties: {
        targetDate: {
          type: ["string", "null"],
          description: "Tanggal target (YYYY-MM-DD atau format teks seperti '28 Desember 2026').",
        },
        timezone: { type: "string", description: "Default Asia/Jakarta." },
      },
    },
  },
  {
    name: "draft_reply",
    description:
      "Simpan rencana keputusan (terima/nego/tanya detail/tolak) beserta draf balasan Bahasa Indonesia internal untuk ditinjau kreator.",
    parameters: {
      type: "object",
      properties: {
        strategy: {
          type: "string",
          enum: ["accept", "negotiate", "ask_details", "reject"],
        },
        reasoning: {
          type: "string",
          description: "Alasan terstruktur di balik strategi yang direkomendasikan.",
        },
        replyBody: {
          type: "string",
          description: "Draf balasan sopan berbahasa Indonesia yang siap diedit kreator.",
        },
      },
      required: ["strategy", "reasoning", "replyBody"],
    },
  },
  {
    name: "save_deal",
    description:
      "Tier 1 (Memerlukan Persetujuan Kreator): Ajukan penyimpanan kesepakatan deal ke antrean persetujuan kreator.",
    parameters: {
      type: "object",
      properties: {
        finalPrice: { type: "integer", minimum: 0 },
        currency: { type: "string" },
        usageRights: { type: ["string", "null"] },
        revisions: { type: "integer", minimum: 0 },
        publishDate: { type: ["string", "null"] },
        deadline: { type: ["string", "null"] },
        notes: { type: "string" },
      },
      required: ["finalPrice", "currency"],
    },
  },
  {
    name: "create_reminder",
    description:
      "Tier 1 (Memerlukan Persetujuan Kreator): Ajukan pembuatan pengingat tenggat ke antrean persetujuan kreator.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        remindAt: {
          type: "string",
          description: "Tanggal/waktu pengingat dalam format ISO 8601 atau YYYY-MM-DD.",
        },
        eventType: {
          type: "string",
          enum: ["reminder", "deadline", "publish"],
        },
      },
      required: ["title", "remindAt"],
    },
  },
  {
    name: "send_email",
    description:
      "Tier 2 (Memerlukan Persetujuan & Pratinjau Kreator): Ajukan pengiriman balasan ke portal brand dan notifikasi email ke alamat yang diizinkan.",
    parameters: {
      type: "object",
      properties: {
        recipientEmail: { type: ["string", "null"] },
        subject: { type: "string" },
        body: { type: "string" },
        publishToBrandPortal: { type: "boolean" },
      },
      required: ["subject", "body"],
    },
  },
];

export interface ValidatedToolRequest {
  toolName: AllowedToolName;
  tier: ToolTier;
  requiresApproval: boolean;
  parsedArgs: unknown;
}

export type ToolValidationOutcome =
  | { ok: true; data: ValidatedToolRequest }
  | {
      ok: false;
      errorCode: "TOOL_NOT_ALLOWLISTED" | "INVALID_TOOL_JSON" | "INVALID_TOOL_ARGUMENTS";
      message: string;
    };

/**
 * Validates any LLM tool call against the backend allowlist, fixed tier policy,
 * and strict Zod argument schema (Phase B6.2 & B6.3).
 */
export function validateAgentToolCall(
  toolName: string,
  rawArguments: string,
): ToolValidationOutcome {
  if (!isAllowedTool(toolName)) {
    return {
      ok: false,
      errorCode: "TOOL_NOT_ALLOWLISTED",
      message: `Tool '${toolName}' tidak ada dalam allowlist backend dan ditolak.`,
    };
  }

  let rawParsed: unknown;
  try {
    rawParsed = rawArguments.trim() ? JSON.parse(rawArguments) : {};
  } catch {
    return {
      ok: false,
      errorCode: "INVALID_TOOL_JSON",
      message: `Argumen tool '${toolName}' bukan JSON yang valid.`,
    };
  }

  const schema = TOOL_INPUT_SCHEMAS[toolName];
  const parsed = schema.safeParse(rawParsed);
  if (!parsed.success) {
    const issueSummary = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    return {
      ok: false,
      errorCode: "INVALID_TOOL_ARGUMENTS",
      message: `Argumen tool '${toolName}' tidak lolos validasi skema: ${issueSummary}`,
    };
  }

  // Tier and requiresApproval ALWAYS come from backend policy, NEVER from LLM output
  const policy = getToolPolicy(toolName);
  return {
    ok: true,
    data: {
      toolName,
      tier: policy.tier,
      requiresApproval: policy.requiresApproval,
      parsedArgs: parsed.data,
    },
  };
}
