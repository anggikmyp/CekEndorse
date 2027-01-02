import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";
import {
  mockGetOfferAnalysisDetail,
  mockPreviewOfferAnalysis,
  mockRunOfferAnalysisDetail,
  mockSaveOfferCorrections,
} from "./analysisMock";

const EXTRACTION_OVERRIDES_KEY = "cekendorse_extraction_overrides_v1";

function loadExtractionOverrides() {
  try {
    const raw = localStorage.getItem(EXTRACTION_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveExtractionOverride(offerId, fields) {
  try {
    const map = loadExtractionOverrides();
    map[offerId] = {
      contentType: fields.contentType ?? null,
      contentQuantity: fields.contentQuantity ?? null,
      deadline: fields.deadline ?? null,
      usageRights: fields.usageRights ?? null,
      revisions: fields.revisions ?? null,
      paymentTerms: fields.paymentTerms ?? null,
    };
    localStorage.setItem(EXTRACTION_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function previewOfferAnalysis({ rawText, sourcePlatform }) {
  return mockPreviewOfferAnalysis({
    rawText: rawText.trim(),
    sourcePlatform: sourcePlatform?.trim() || "",
  });
}

async function getAccessToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token || null;
}

function normalizeLiveDetail(offer, analysisPayload) {
  const latestExtraction =
    analysisPayload?.extraction ||
    analysisPayload?.latestExtraction?.data ||
    offer?.extractedData ||
    null;

  const riskAssessment =
    analysisPayload?.riskAssessment ||
    analysisPayload?.latestRiskAssessment ||
    null;

  const rawFlags = Array.isArray(riskAssessment?.flags)
    ? riskAssessment.flags
    : Array.isArray(riskAssessment?.riskFlags)
      ? riskAssessment.riskFlags
      : [];

  const riskFlags = rawFlags.map((flag, idx) => {
    const severity =
      flag.severity === "high" || flag.level === "high"
        ? "high"
        : flag.severity === "medium" || flag.level === "medium"
          ? "medium"
          : "low";
    const prefix =
      severity === "high"
        ? "Indikasi Tinggi"
        : severity === "medium"
          ? "Indikasi Sedang"
          : "Indikasi Rendah";

    return {
      id: flag.id || `flag-${idx}`,
      severity,
      title: `${prefix} · ${flag.category || flag.title || "Perlu Tinjauan"}`,
      mobileTitle: `${prefix} · ${flag.category || flag.title || "Risiko"}`,
      reason: flag.reason || flag.explanation || "Perlu peninjauan manual kreator.",
      quote: flag.triggerQuote || flag.quote || flag.excerpt || "",
    };
  });

  const highCount = riskFlags.filter((f) => f.severity === "high").length;
  const mediumCount = riskFlags.filter((f) => f.severity === "medium").length;
  const lowCount = riskFlags.filter((f) => f.severity === "low").length;

  const contentItems = Array.isArray(latestExtraction?.contentItems)
    ? latestExtraction.contentItems
    : [];
  const firstItem = contentItems[0];
  const budgetAmt =
    latestExtraction?.budget?.amount ?? offer?.budgetAmount ?? null;

  const hasAnalysis = Boolean(latestExtraction || riskFlags.length > 0);

  return {
    id: offer?.id,
    analysisStatus: hasAnalysis ? "succeeded" : "not_analyzed",
    rawText: offer?.rawText || "",
    extracted: {
      brandName: latestExtraction?.brandName ?? offer?.brandName ?? null,
      contentType: firstItem?.type || null,
      contentQuantity: firstItem?.quantity ? `${firstItem.quantity} konten` : null,
      budgetDisplay: budgetAmt !== null ? formatRupiah(budgetAmt) : null,
      budgetAmount: budgetAmt,
      deadline: latestExtraction?.deadline ?? null,
      hasScheduleConflict: Boolean(analysisPayload?.scheduleConflict?.hasConflict),
      usageRights: latestExtraction?.usageRights ?? null,
      hasUsageRisk: highCount > 0 && Boolean(latestExtraction?.usageRights),
      revisions:
        latestExtraction?.revisions !== null &&
        latestExtraction?.revisions !== undefined
          ? `${latestExtraction.revisions} kali`
          : null,
      paymentTerms: latestExtraction?.paymentTerms ?? null,
    },
    riskSummary: { highCount, mediumCount, lowCount },
    riskFlags,
  };
}

export async function fetchOfferAnalysisDetail(offerId, { simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockGetOfferAnalysisDetail(offerId, { simulateState });
  }

  const token = await getAccessToken();
  const [offerRes, analysisRes] = await Promise.all([
    apiRequest(`/api/offers/${offerId}`, { accessToken: token, signal }),
    apiRequest(`/api/offers/${offerId}/analyze`, {
      accessToken: token,
      signal,
    }).catch(() => ({ data: null })),
  ]);

  const detail = normalizeLiveDetail(offerRes?.data, analysisRes?.data);
  const localOverride = loadExtractionOverrides()[offerId];
  if (localOverride) {
    return {
      ...detail,
      extracted: {
        ...detail.extracted,
        ...localOverride,
      },
    };
  }
  return detail;
}

export async function runOfferAnalysis(offerId) {
  if (USE_MOCK_AUTH) {
    return mockRunOfferAnalysisDetail(offerId);
  }

  const token = await getAccessToken();
  const [offerRes, runRes] = await Promise.all([
    apiRequest(`/api/offers/${offerId}`, { accessToken: token }),
    apiRequest(`/api/offers/${offerId}/analyze`, {
      method: "POST",
      accessToken: token,
    }),
  ]);

  return normalizeLiveDetail(offerRes?.data, runRes?.data);
}

export async function saveOfferExtractionCorrections(offerId, extracted) {
  if (USE_MOCK_AUTH) {
    return mockSaveOfferCorrections(offerId, extracted);
  }

  const token = await getAccessToken();
  const parsedBudget =
    extracted.budgetDisplay && /\d/.test(extracted.budgetDisplay)
      ? Number(String(extracted.budgetDisplay).replace(/[^\d]/g, ""))
      : null;

  const patchPayload = {
    brandName: extracted.brandName?.trim() || null,
    budgetAmount:
      parsedBudget !== null && !Number.isNaN(parsedBudget)
        ? parsedBudget
        : null,
  };

  await apiRequest(`/api/offers/${offerId}`, {
    method: "PATCH",
    accessToken: token,
    body: patchPayload,
  });

  // Persist the remaining 6 extraction fields locally until backend exposes
  // a dedicated PATCH endpoint for offer_analyses extraction corrections.
  saveExtractionOverride(offerId, extracted);

  return fetchOfferAnalysisDetail(offerId);
}
