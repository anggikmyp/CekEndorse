import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import {
  formatRupiah,
  getInitials,
} from "@/features/dashboard/utils/dashboardMetrics";
import {
  mockAnalyzeOffer,
  mockCreateOffer,
  mockCreateOfferLink,
  mockDeleteOffer,
  mockGetActiveOfferLink,
  mockListOffers,
} from "./offerMock";

async function getAccessToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token || null;
}

function normalizeOfferLink(raw) {
  if (!raw) return null;
  const linkObj = raw.link || raw;
  const token = raw.token || linkObj.token || linkObj.slug || null;
  const publicUrl =
    raw.publicUrl ||
    linkObj.publicUrl ||
    (token ? `${window.location.origin}/offer/${token}` : null);

  if (!publicUrl) return null;

  return {
    id: linkObj.id || "active-link",
    token,
    url: publicUrl,
    displayUrl: publicUrl.replace(/^https?:\/\//, ""),
    isActive: linkObj.isActive ?? true,
  };
}

function normalizeOfferItem(offer) {
  const brandName =
    offer.brandName || offer.extractedData?.brandName || "Brand Tidak Ditemukan";
  const budget =
    typeof offer.budgetAmount === "number"
      ? offer.budgetAmount
      : typeof offer.extractedData?.budget === "number"
        ? offer.extractedData.budget
        : null;
  const createdDate = offer.createdAt
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(offer.createdAt))
    : "";

  const riskLevel = offer.riskLevel || offer.analysis?.riskLevel || null;
  const isAnalyzed = Boolean(
    offer.analysisStatus === "succeeded" || riskLevel || offer.status !== "submitted",
  );

  let category = "new";
  let statusLabel = "Belum Dianalisis";
  let mobileStatusLabel = "Baru";
  let statusTone = "info";

  if (riskLevel === "high") {
    category = "risk";
    statusLabel = "Risiko Tinggi";
    mobileStatusLabel = "Risiko Tinggi";
    statusTone = "destructive";
  } else if (
    offer.status === "accepted" ||
    offer.status === "deal_active" ||
    offer.status === "completed"
  ) {
    category = "deal";
    statusLabel = "Deal Disepakati";
    mobileStatusLabel = "Deal";
    statusTone = "success";
  } else if (
    offer.status === "under_review" ||
    offer.status === "replied" ||
    offer.status === "negotiating"
  ) {
    category = "approval";
    statusLabel = "Menunggu Approval";
    mobileStatusLabel = "Pending Gate";
    statusTone = "warning";
  }

  const budgetPart = budget !== null ? formatRupiah(budget) : "Anggaran belum ditemukan";

  return {
    id: offer.id,
    brandName,
    initials: getInitials(brandName),
    title: offer.sourcePlatform ? `${brandName} · ${offer.sourcePlatform}` : brandName,
    mobileTitle: brandName,
    summary: [createdDate, budgetPart, isAnalyzed ? "Siap ditinjau" : "Belum dianalisis"]
      .filter(Boolean)
      .join(" · "),
    mobileSummary: [budgetPart, isAnalyzed ? statusLabel : "Belum dianalisis"].join(" · "),
    category,
    statusLabel,
    mobileStatusLabel,
    statusTone,
    isAnalyzed,
    createdAt: offer.createdAt,
  };
}

export async function listCreatorOffers({
  sortOrder = "desc",
  simulateState,
  signal,
} = {}) {
  if (USE_MOCK_AUTH) {
    return mockListOffers({ sortOrder, simulateState });
  }

  const token = await getAccessToken();
  if (!token) return [];

  const res = await apiRequest(
    `/api/offers?page=1&limit=50&sortOrder=${encodeURIComponent(sortOrder)}`,
    {
      method: "GET",
      accessToken: token,
      signal,
    },
  );

  const items = Array.isArray(res?.data) ? res.data : [];
  return items.map(normalizeOfferItem);
}

export async function createCreatorOffer({ rawText, sourcePlatform }) {
  const cleanPayload = {
    rawText: rawText.trim(),
    ...(sourcePlatform?.trim()
      ? { sourcePlatform: sourcePlatform.trim() }
      : {}),
  };

  if (USE_MOCK_AUTH) {
    return mockCreateOffer(cleanPayload);
  }

  const token = await getAccessToken();
  const res = await apiRequest("/api/offers", {
    method: "POST",
    accessToken: token,
    body: cleanPayload,
  });

  return res.data;
}

export async function triggerOfferAnalysis(offerId) {
  if (USE_MOCK_AUTH) {
    return mockAnalyzeOffer(offerId);
  }

  const token = await getAccessToken();
  const res = await apiRequest(`/api/offers/${offerId}/analyze`, {
    method: "POST",
    accessToken: token,
  });

  return res.data;
}

export async function deleteCreatorOffer(offerId) {
  if (USE_MOCK_AUTH) {
    return mockDeleteOffer(offerId);
  }

  const token = await getAccessToken();
  const res = await apiRequest(`/api/offers/${offerId}`, {
    method: "DELETE",
    accessToken: token,
  });

  return res.data;
}

export async function fetchActivePublicOfferLink() {
  if (USE_MOCK_AUTH) {
    return mockGetActiveOfferLink();
  }

  const token = await getAccessToken();
  if (!token) return null;

  const res = await apiRequest("/api/offer-links", {
    method: "GET",
    accessToken: token,
  });

  const links = Array.isArray(res?.data) ? res.data : [];
  const active = links.find((item) => item?.isActive !== false) || links[0];
  return normalizeOfferLink(active);
}

export async function createPublicOfferLink() {
  if (USE_MOCK_AUTH) {
    return mockCreateOfferLink();
  }

  const token = await getAccessToken();
  const res = await apiRequest("/api/offer-links", {
    method: "POST",
    accessToken: token,
    body: {},
  });

  return normalizeOfferLink(res?.data);
}
