import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";

// Data contoh mengikuti Figma
const mockOffers = [
  { id: "OFF-2026-884", brandName: "3 TikTok Video Review", budgetAmount: 4500000, status: "negotiating", createdAt: "2026-12-22T01:21:00Z" },
  { id: "OFF-2026-879", brandName: "2 IG Reels Unboxing", budgetAmount: 3000000, status: "submitted", createdAt: "2026-12-21T02:00:00Z" },
  { id: "OFF-2026-841", brandName: "1 TikTok Review Serum", budgetAmount: 3500000, status: "completed", createdAt: "2026-12-15T02:00:00Z" },
  { id: "OFF-2026-812", brandName: "1 IG Story Promo", budgetAmount: 750000, status: "rejected", createdAt: "2026-12-10T02:00:00Z" },
];

export async function listBrandOffers() {
  if (USE_MOCK_AUTH) return mockOffers;

  const session = (await supabase?.auth.getSession())?.data?.session;
  const response = await apiRequest("/api/brand/offers?page=1&limit=50", { accessToken: session?.access_token });
  return response.data;
}

const mockMessages = {
  "OFF-2026-884": [
    {
      id: "m1",
      senderRole: "creator",
      createdAt: "2026-12-22T01:21:00Z",
      body: "Halo, terima kasih atas tawarannya!\n1. Untuk 3 video TikTok + lisensi iklan 90 hari, tarif yang saya ajukan Rp 8.100.000.\n2. Saya usulkan tayang 29 Des 2026 (19:00 WIB).\n3. Mohon konfirmasi maksimal 2x revisi minor dan DP 50%.",
    },
  ],
};

async function authOptions() {
  const session = (await supabase?.auth.getSession())?.data?.session;
  return { accessToken: session?.access_token };
}

export async function getBrandOffer(id) {
  if (USE_MOCK_AUTH) {
    const offer = mockOffers.find((item) => item.id === id);
    if (!offer) throw new Error("Tawaran tidak ditemukan.");
    return { offer: { ...offer }, messages: [...(mockMessages[id] || [])] };
  }

  const response = await apiRequest(`/api/brand/offers/${encodeURIComponent(id)}`, await authOptions());
  return response.data;
}

export async function respondBrandOffer(id, decision, message) {
  if (USE_MOCK_AUTH) {
    const offer = mockOffers.find((item) => item.id === id);
    offer.status = { agree: "accepted", negotiate: "negotiating", reject: "rejected" }[decision];
    const fallback = decision === "agree" ? "Brand menyetujui balasan kreator." : "Brand menolak tawaran ini.";
    (mockMessages[id] ||= []).push({ id: crypto.randomUUID(), senderRole: "brand", body: message || fallback, createdAt: new Date().toISOString() });
    return;
  }

  await apiRequest(`/api/brand/offers/${encodeURIComponent(id)}/respond`, {
    ...(await authOptions()),
    method: "POST",
    body: message ? { decision, message } : { decision },
  });
}