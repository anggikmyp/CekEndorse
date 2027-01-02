import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import {
  mockCalculatePrice,
  mockFetchRateCards,
  mockSaveRateCard,
} from "./pricingMock";

async function getToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token;
}

export async function fetchCreatorRateCards({ simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockFetchRateCards({ simulateState });
  }
  const token = await getToken();
  const res = await apiRequest("/api/rate-cards", {
    accessToken: token,
    signal,
  });
  return Array.isArray(res?.data?.items) ? res.data.items : [];
}

export async function upsertCreatorRateCard(payload) {
  if (USE_MOCK_AUTH) {
    return mockSaveRateCard(payload);
  }
  const token = await getToken();
  const res = await apiRequest("/api/rate-cards", {
    method: "PUT",
    accessToken: token,
    body: {
      contentType: payload.contentType,
      baseRate: Math.max(0, Math.round(Number(payload.baseRate) || 0)),
      minimumPrice:
        payload.minimumPrice !== null && payload.minimumPrice !== undefined
          ? Math.max(0, Math.round(Number(payload.minimumPrice) || 0))
          : null,
      currency: payload.currency || "IDR",
    },
  });
  return res?.data;
}

export async function calculateOfferPrice(payload) {
  if (USE_MOCK_AUTH) {
    return mockCalculatePrice(payload);
  }
  const token = await getToken();
  const res = await apiRequest("/api/pricing/calculate", {
    method: "POST",
    accessToken: token,
    body: payload,
  });
  const data = res?.data || {};
  const recommendedTotal = Number(data.recommendedPrice ?? data.recommendedTotal ?? 0);
  const offeredBudget =
    typeof payload.offeredBudget === "number" && payload.offeredBudget > 0
      ? payload.offeredBudget
      : null;

  return {
    ...data,
    recommendedTotal,
    offeredBudget,
    delta: offeredBudget !== null ? recommendedTotal - offeredBudget : null,
    deltaPct:
      offeredBudget !== null && recommendedTotal > 0
        ? Math.round(((offeredBudget - recommendedTotal) / recommendedTotal) * 100)
        : null,
    assumptionsText:
      data.disclaimer ||
      data.assumptions?.join(" ") ||
      "Rekomendasi harga dihitung oleh backend berdasarkan komponen konten, lisensi iklan, eksklusivitas, dan revisi.",
  };
}
