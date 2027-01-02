import { ApiClientError } from "@/lib/apiClient";

const MOCK_RATE_CARD_KEY = "cekendorse_mock_rate_cards_v1";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const DEFAULT_REFERENCE_RATES = {
  reels: 350_000,
  story: 120_000,
  feed: 250_000,
  video: 500_000,
  other: 200_000,
};

export const USAGE_RIGHTS_OPTIONS = [
  {
    value: "organic_only",
    label: "Organik Saja (+Rp 0)",
    shortLabel: "Organik Saja",
    multiplier: 0,
  },
  {
    value: "paid_ads_30d",
    label: "30 Hari (+25%)",
    shortLabel: "30 Hari",
    multiplier: 0.25,
  },
  {
    value: "paid_ads_90d",
    label: "90 Hari (+50%)",
    shortLabel: "90 Hari",
    multiplier: 0.5,
  },
  {
    value: "perpetual",
    label: "Selamanya (+100%)",
    shortLabel: "Selamanya",
    multiplier: 1.0,
  },
];

export const EXCLUSIVITY_OPTIONS = [
  { value: 0, label: "Tanpa Eksklusivitas (+Rp 0)", shortLabel: "Tidak Ada" },
  { value: 900_000, label: "30 Hari (+Rp 900.000)", shortLabel: "30 Hari" },
  { value: 1_800_000, label: "60 Hari (+Rp 1.800.000)", shortLabel: "60 Hari" },
  { value: 2_700_000, label: "90 Hari (+Rp 2.700.000)", shortLabel: "90 Hari" },
];

export const CONTENT_TYPE_OPTIONS = [
  { value: "video", label: "TikTok Video" },
  { value: "reels", label: "IG Reels" },
  { value: "story", label: "IG Story" },
  { value: "feed", label: "IG Feed" },
  { value: "other", label: "Konten Lainnya" },
];

const SEED_RATE_CARDS = [
  { contentType: "reels", baseRate: 2_000_000, minimumPrice: 6_500_000, currency: "IDR" },
  { contentType: "video", baseRate: 1_800_000, minimumPrice: 6_500_000, currency: "IDR" },
  { contentType: "story", baseRate: 600_000, minimumPrice: 1_500_000, currency: "IDR" },
  { contentType: "feed", baseRate: 1_200_000, minimumPrice: 3_000_000, currency: "IDR" },
];

export const MOCK_ACTIVE_OFFERS_FOR_PRICING = [
  {
    id: "offer-glownusa",
    brandName: "GlowNusa Skincare",
    deliverableLabel: "3 TikTok Video Review",
    contentType: "video",
    quantity: 3,
    offeredBudget: 4_500_000,
    usageRightsTier: "paid_ads_90d",
    exclusivityFee: 900_000,
    requestedRevisions: 2,
    categoryLabel: "Skincare",
  },
  {
    id: "offer-kopi-senja",
    brandName: "Kopi Senja",
    deliverableLabel: "2 IG Reels + 3 Story",
    contentType: "reels",
    quantity: 2,
    offeredBudget: 4_000_000,
    usageRightsTier: "paid_ads_30d",
    exclusivityFee: 0,
    requestedRevisions: 2,
    categoryLabel: "F&B",
  },
  {
    id: "offer-loka-coffee",
    brandName: "Loka Coffee Roasters",
    deliverableLabel: "1 IG Reels Review",
    contentType: "reels",
    quantity: 1,
    offeredBudget: 3_200_000,
    usageRightsTier: "organic_only",
    exclusivityFee: 0,
    requestedRevisions: 1,
    categoryLabel: "F&B",
  },
];

function loadRateCards() {
  try {
    const raw = localStorage.getItem(MOCK_RATE_CARD_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_RATE_CARD_KEY, JSON.stringify(SEED_RATE_CARDS));
      return SEED_RATE_CARDS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_RATE_CARDS;
  } catch {
    return SEED_RATE_CARDS;
  }
}

export async function mockFetchRateCards({ simulateState } = {}) {
  await delay(250);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat rate card privat Anda. Silakan coba lagi.",
      status: 503,
    });
  }
  return loadRateCards();
}

export async function mockSaveRateCard(payload) {
  await delay(300);
  const current = loadRateCards();
  const idx = current.findIndex((r) => r.contentType === payload.contentType);
  const saved = {
    contentType: payload.contentType,
    baseRate: Math.max(0, Math.round(Number(payload.baseRate) || 0)),
    minimumPrice:
      payload.minimumPrice !== null && payload.minimumPrice !== undefined
        ? Math.max(0, Math.round(Number(payload.minimumPrice) || 0))
        : null,
    currency: payload.currency || "IDR",
  };
  if (idx >= 0) {
    current[idx] = saved;
  } else {
    current.push(saved);
  }
  localStorage.setItem(MOCK_RATE_CARD_KEY, JSON.stringify(current));
  return saved;
}

export async function mockCalculatePrice(payload) {
  await delay(250);

  const savedCards = loadRateCards();
  const savedMap = Object.fromEntries(savedCards.map((c) => [c.contentType, c]));
  const useSavedRateCard = payload.useSavedRateCard !== false;

  const items = (payload.contentItems || []).map((item) => {
    let unitRate = DEFAULT_REFERENCE_RATES[item.type] ?? 200_000;
    let rateSource = "default_reference";

    if (typeof item.customUnitRate === "number" && item.customUnitRate >= 0) {
      unitRate = item.customUnitRate;
      rateSource = "custom_offer";
    } else if (useSavedRateCard && savedMap[item.type]) {
      unitRate = savedMap[item.type].baseRate;
      rateSource = "rate_card";
    }

    return {
      type: item.type,
      quantity: item.quantity,
      unitRate,
      rateSource,
      subtotal: unitRate * item.quantity,
    };
  });

  const baseSubtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const difficultyFactor = Number(payload.difficultyFactor) || 0;
  const difficultyFee = Math.round(baseSubtotal * difficultyFactor);

  const tierObj =
    USAGE_RIGHTS_OPTIONS.find((u) => u.value === payload.usageRightsTier) ||
    USAGE_RIGHTS_OPTIONS[0];
  const usageRightsFee =
    typeof payload.usageRightsFee === "number"
      ? payload.usageRightsFee
      : Math.round(baseSubtotal * tierObj.multiplier);

  const exclusivityFee = Math.max(0, Math.round(Number(payload.exclusivityFee) || 0));
  const includedRevisions = Number(payload.includedRevisions ?? 2);
  const requestedRevisions = Number(payload.requestedRevisions ?? 0);
  const extraRevisionCount = Math.max(0, requestedRevisions - includedRevisions);
  const extraRevisionFeePerUnit = Number(payload.extraRevisionFeePerUnit ?? 50_000);
  const extraRevisionFee = extraRevisionCount * extraRevisionFeePerUnit;

  const rawTotal =
    baseSubtotal +
    difficultyFee +
    usageRightsFee +
    exclusivityFee +
    extraRevisionFee;

  const minimumPrice =
    useSavedRateCard && typeof payload.minimumPrice === "number" && payload.minimumPrice > 0
      ? payload.minimumPrice
      : null;
  const appliedMinimumFloor = Boolean(minimumPrice && rawTotal < minimumPrice);
  const recommendedTotal = appliedMinimumFloor ? minimumPrice : rawTotal;

  const offeredBudget =
    typeof payload.offeredBudget === "number" && payload.offeredBudget > 0
      ? payload.offeredBudget
      : null;
  const delta = offeredBudget !== null ? recommendedTotal - offeredBudget : null;
  const deltaPct =
    offeredBudget !== null && recommendedTotal > 0
      ? Math.round(((offeredBudget - recommendedTotal) / recommendedTotal) * 100)
      : null;

  const usesDefaultReference = items.some((i) => i.rateSource === "default_reference");

  return {
    engineVersion: "pricing-prd-9.3-v1.0",
    currency: payload.currency || "IDR",
    items,
    baseSubtotal,
    difficultyFee,
    usageRightsFee,
    usageRightsTier: tierObj.value,
    usageRightsLabel: tierObj.shortLabel,
    exclusivityFee,
    includedRevisions,
    requestedRevisions,
    extraRevisionCount,
    extraRevisionFee,
    rawTotal,
    minimumPrice,
    appliedMinimumFloor,
    recommendedTotal,
    offeredBudget,
    delta,
    deltaPct,
    usesDefaultReference,
    assumptionsText: usesDefaultReference
      ? "Menggunakan tarif acuan bawaan (perkiraan, bukan patokan pasar). Anda dapat mengubah tarif per tawaran atau menyimpan rate card pribadi kapan saja."
      : `Perhitungan mengasumsikan lisensi iklan ${tierObj.shortLabel.toLowerCase()}, maksimal ${includedRevisions} kali revisi minor, dan DP 50% sebelum produksi. Anda dapat menyesuaikan angka kapan saja.`,
  };
}
