import { z } from "zod";

export const EXTRACTION_SCHEMA_VERSION = "extraction-schema-v1.0";

export const ExtractedContentItemSchema = z.object({
  type: z.enum(["reels", "story", "feed", "video", "other"]),
  quantity: z.number().int().positive(),
});

export const OfferExtractionSchema = z.object({
  brandName: z.string().trim().min(1).nullable(),
  contentItems: z.array(ExtractedContentItemSchema),
  budget: z.object({
    amount: z.number().nonnegative().nullable(),
    currency: z.string().trim().min(3).max(10).default("IDR"),
  }),
  deadline: z.string().trim().min(1).nullable(),
  usageRights: z.string().trim().min(1).nullable(),
  revisions: z.number().int().nonnegative().nullable(),
  paymentTerms: z.string().trim().min(1).nullable(),
  missingFields: z.array(z.string()).default([]),
});

export type OfferExtractionResult = z.infer<typeof OfferExtractionSchema>;

/**
 * Deterministically computes missing core fields from validated extraction
 * so the UI never relies solely on the LLM to report missing terms (FR-03).
 */
export function computeDeterministicMissingFields(
  data: Omit<OfferExtractionResult, "missingFields">,
): string[] {
  const missing: string[] = [];

  if (!data.brandName) missing.push("brandName");
  if (data.contentItems.length === 0) missing.push("contentItems");
  if (data.budget.amount === null) missing.push("budget");
  if (!data.deadline) missing.push("deadline");
  if (!data.usageRights) missing.push("usageRights");
  if (data.revisions === null) missing.push("revisions");
  if (!data.paymentTerms) missing.push("paymentTerms");

  return missing;
}

/**
 * Strips optional markdown JSON code fences and parses a JSON object safely.
 */
export function parseModelJsonObject(rawContent: string): unknown {
  const trimmed = rawContent.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch?.[1] ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Invalid JSON object");
  }
}

export function validateAndNormalizeExtraction(rawContent: string):
  | { success: true; data: OfferExtractionResult }
  | { success: false; errorSummary: string } {
  let parsedJson: unknown;
  try {
    parsedJson = parseModelJsonObject(rawContent);
  } catch {
    return {
      success: false,
      errorSummary: "Output bukan JSON valid.",
    };
  }

  const result = OfferExtractionSchema.safeParse(parsedJson);
  if (!result.success) {
    const summary = result.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    return { success: false, errorSummary: summary };
  }

  const missingFields = computeDeterministicMissingFields(result.data);
  return {
    success: true,
    data: {
      ...result.data,
      missingFields,
    },
  };
}
