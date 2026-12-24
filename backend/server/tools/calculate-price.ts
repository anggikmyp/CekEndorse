import "server-only";
import { z } from "zod";

export const PRICING_ENGINE_VERSION = "pricing-prd-9.3-v1.0";

export const DEFAULT_RATE_DISCLAIMER =
  "Menggunakan tarif acuan bawaan (perkiraan, bukan patokan pasar). Anda dapat mengubah tarif per tawaran atau menyimpan rate card pribadi secara opsional.";

export type ContentType = "reels" | "story" | "feed" | "video" | "other";

/**
 * Default reference rates in IDR for creators without a saved rate card (FR-05, PRD 9.3).
 * Explicitly labeled as an estimate ("perkiraan, bukan patokan pasar").
 */
export const DEFAULT_REFERENCE_RATES_IDR: Record<ContentType, number> = {
  reels: 350_000,
  story: 120_000,
  feed: 250_000,
  video: 500_000,
  other: 200_000,
};

export const DEFAULT_INCLUDED_REVISIONS = 2;
export const DEFAULT_EXTRA_REVISION_FEE_IDR = 50_000;

export const USAGE_RIGHTS_MULTIPLIERS = {
  organic_only: 0,
  paid_ads_30d: 0.25,
  paid_ads_90d: 0.5,
  perpetual: 1.0,
} as const;

export type UsageRightsTier = keyof typeof USAGE_RIGHTS_MULTIPLIERS;

export const PricingContentItemSchema = z.object({
  type: z.enum(["reels", "story", "feed", "video", "other"]),
  quantity: z.number().int().min(1).max(100),
  /** Optional per-offer unit rate override chosen by creator (works without saved rate card). */
  customUnitRate: z.number().nonnegative().max(1_000_000_000).optional(),
});

export const CalculatePriceInputSchema = z.object({
  contentItems: z.array(PricingContentItemSchema).min(1).max(20),
  /** Production/editing difficulty multiplier: 0 = standard, 0.25 = +25%, max 2.0 (+200%). */
  difficultyFactor: z.number().min(0).max(2).default(0),
  /** Explicit usage rights fee in currency units. Takes precedence over usageRightsTier if provided. */
  usageRightsFee: z.number().nonnegative().max(1_000_000_000).optional(),
  /** Optional standardized usage rights tier used when usageRightsFee is not explicitly supplied. */
  usageRightsTier: z
    .enum(["organic_only", "paid_ads_30d", "paid_ads_90d", "perpetual"])
    .default("organic_only"),
  /** Optional exclusivity fee in currency units. */
  exclusivityFee: z.number().nonnegative().max(1_000_000_000).default(0),
  /** Total revisions requested in offer. */
  requestedRevisions: z.number().int().min(0).max(50).default(0),
  /** Revisions included in base rate before extra revision charges apply. */
  includedRevisions: z
    .number()
    .int()
    .min(0)
    .max(20)
    .default(DEFAULT_INCLUDED_REVISIONS),
  /** Charge per revision exceeding includedRevisions. */
  extraRevisionFeePerUnit: z
    .number()
    .nonnegative()
    .max(100_000_000)
    .default(DEFAULT_EXTRA_REVISION_FEE_IDR),
  /** Optional creator minimum acceptable price floor (enforced per PRD 9.3). */
  minimumPrice: z.number().nonnegative().max(1_000_000_000).nullable().optional(),
  /** Optional brand offered budget for comparison context. */
  offeredBudget: z.number().nonnegative().max(1_000_000_000).nullable().optional(),
  currency: z.string().trim().min(3).max(10).default("IDR"),
});

export type CalculatePriceInput = z.input<typeof CalculatePriceInputSchema>;
export type ValidatedCalculatePriceInput = z.infer<typeof CalculatePriceInputSchema>;

export interface SavedRateCardLookup {
  [contentType: string]: {
    baseRate: number;
    minimumPrice: number | null;
  };
}

export interface PricingItemBreakdown {
  type: ContentType;
  quantity: number;
  unitRate: number;
  rateSource: "custom_offer" | "rate_card" | "default_reference";
  baseSubtotal: number;
  difficultySurcharge: number;
  lineTotal: number;
}

export interface PriceCalculationResult {
  engineVersion: string;
  currency: string;
  suggestedPrice: number;
  subtotalBeforeMinimum: number;
  minimumPriceFloor: number | null;
  minimumPriceApplied: boolean;
  usedDefaultReferenceRates: boolean;
  rateDisclaimer: string | null;
  breakdown: {
    items: PricingItemBreakdown[];
    contentBaseTotal: number;
    difficultyFactor: number;
    difficultyTotal: number;
    usageRightsFee: number;
    usageRightsTier: UsageRightsTier;
    exclusivityFee: number;
    extraRevisionsCount: number;
    extraRevisionFeeTotal: number;
  };
  comparison: {
    offeredBudget: number | null;
    differenceFromSuggested: number | null;
    status: "above_or_fair" | "below_suggested" | "unknown";
  };
}

/**
 * Pure deterministic pricing engine implementing PRD Section 9.3 (FR-05, FR-06):
 * Harga = Σ(jumlah konten × tarif per jenis × (1 + faktor kesulitan))
 *         + biaya hak pakai + biaya eksklusivitas + biaya revisi tambahan
 * If minimumPrice is set, final suggestedPrice >= minimumPrice.
 *
 * Identical inputs ALWAYS produce identical outputs. AI NEVER computes final prices.
 */
export function calculateDeterministicPrice(
  rawInput: CalculatePriceInput,
  savedRateCards: SavedRateCardLookup = {},
): PriceCalculationResult {
  const input = CalculatePriceInputSchema.parse(rawInput);

  let usedDefaultReferenceRates = false;
  let contentBaseTotal = 0;
  let difficultyTotal = 0;
  let derivedRateCardMinimum: number | null = null;

  const items: PricingItemBreakdown[] = input.contentItems.map((item) => {
    let unitRate: number;
    let rateSource: PricingItemBreakdown["rateSource"];

    const savedCard = savedRateCards[item.type];
    if (item.customUnitRate !== undefined) {
      unitRate = Math.round(item.customUnitRate);
      rateSource = "custom_offer";
    } else if (savedCard !== undefined) {
      unitRate = Math.round(savedCard.baseRate);
      rateSource = "rate_card";
      const rcMin = savedCard.minimumPrice;
      if (rcMin !== null && rcMin !== undefined) {
        derivedRateCardMinimum =
          (derivedRateCardMinimum ?? 0) + Math.round(rcMin) * item.quantity;
      }
    } else {
      unitRate = DEFAULT_REFERENCE_RATES_IDR[item.type];
      rateSource = "default_reference";
      usedDefaultReferenceRates = true;
    }

    const baseSubtotal = item.quantity * unitRate;
    const difficultySurcharge = Math.round(baseSubtotal * input.difficultyFactor);
    const lineTotal = baseSubtotal + difficultySurcharge;

    contentBaseTotal += baseSubtotal;
    difficultyTotal += difficultySurcharge;

    return {
      type: item.type,
      quantity: item.quantity,
      unitRate,
      rateSource,
      baseSubtotal,
      difficultySurcharge,
      lineTotal,
    };
  });

  const usageRightsFee =
    input.usageRightsFee !== undefined
      ? Math.round(input.usageRightsFee)
      : Math.round(
          (contentBaseTotal + difficultyTotal) *
            USAGE_RIGHTS_MULTIPLIERS[input.usageRightsTier],
        );

  const exclusivityFee = Math.round(input.exclusivityFee);
  const extraRevisionsCount = Math.max(
    0,
    input.requestedRevisions - input.includedRevisions,
  );
  const extraRevisionFeeTotal =
    extraRevisionsCount * Math.round(input.extraRevisionFeePerUnit);

  const subtotalBeforeMinimum =
    contentBaseTotal +
    difficultyTotal +
    usageRightsFee +
    exclusivityFee +
    extraRevisionFeeTotal;

  const minimumPriceFloor =
    input.minimumPrice !== undefined && input.minimumPrice !== null
      ? Math.round(input.minimumPrice)
      : derivedRateCardMinimum;

  const minimumPriceApplied =
    minimumPriceFloor !== null && subtotalBeforeMinimum < minimumPriceFloor;

  const suggestedPrice = minimumPriceApplied
    ? (minimumPriceFloor as number)
    : subtotalBeforeMinimum;

  const offeredBudget =
    input.offeredBudget !== undefined && input.offeredBudget !== null
      ? Math.round(input.offeredBudget)
      : null;

  const differenceFromSuggested =
    offeredBudget !== null ? offeredBudget - suggestedPrice : null;

  const comparisonStatus: PriceCalculationResult["comparison"]["status"] =
    offeredBudget === null
      ? "unknown"
      : offeredBudget >= suggestedPrice
        ? "above_or_fair"
        : "below_suggested";

  return {
    engineVersion: PRICING_ENGINE_VERSION,
    currency: input.currency,
    suggestedPrice,
    subtotalBeforeMinimum,
    minimumPriceFloor,
    minimumPriceApplied,
    usedDefaultReferenceRates,
    rateDisclaimer: usedDefaultReferenceRates ? DEFAULT_RATE_DISCLAIMER : null,
    breakdown: {
      items,
      contentBaseTotal,
      difficultyFactor: input.difficultyFactor,
      difficultyTotal,
      usageRightsFee,
      usageRightsTier: input.usageRightsTier,
      exclusivityFee,
      extraRevisionsCount,
      extraRevisionFeeTotal,
    },
    comparison: {
      offeredBudget,
      differenceFromSuggested,
      status: comparisonStatus,
    },
  };
}

/**
 * Helper to infer a UsageRightsTier deterministically from extracted usageRights text.
 */
export function inferUsageRightsTierFromText(
  usageRightsText: string | null | undefined,
): UsageRightsTier {
  if (!usageRightsText) return "organic_only";
  const lower = usageRightsText.toLowerCase();
  if (
    /(?:tanpa\s+batas|selamanya|seumur\s+hidup|permanen|perpetual|unlimited)/i.test(
      lower,
    )
  ) {
    return "perpetual";
  }
  if (/(?:90\s*hari|3\s*bulan|6\s*bulan|1\s*tahun|12\s*bulan)/i.test(lower)) {
    return "paid_ads_90d";
  }
  if (/(?:iklan|ads|boost|whitelisting|paid|30\s*hari|1\s*bulan)/i.test(lower)) {
    return "paid_ads_30d";
  }
  return "organic_only";
}
