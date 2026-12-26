import { ApiClientError } from "@/lib/apiClient";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_DASHBOARD_DATA = {
  summary: {
    totalOffers: 10,
    safeOffersCount: 6,
    potentialDealValue: 18_400_000,
    highRiskCount: 2,
    pendingApprovalsCount: 3,
    evaluatedCount: 8,
    evaluatedTarget: 10,
    activeSlots: 6,
    maxSlots: 8,
  },
  calendar: {
    monthLabel: "Des 2026 · WIB",
    conflictSummary: "1 Bentrok · 26 Des",
    conflictLegend: "Bentrok (26 Des)",
    days: [
      { day: 7, type: "normal" },
      { day: 8, type: "normal" },
      { day: 9, type: "done" },
      { day: 10, type: "normal" },
      { day: 11, type: "normal" },
      { day: 12, type: "normal" },
      { day: 13, type: "normal" },
      { day: 14, type: "done" },
      { day: 15, type: "normal" },
      { day: 16, type: "normal" },
      { day: 17, type: "scheduled" },
      { day: 18, type: "normal" },
      { day: 19, type: "normal" },
      { day: 20, type: "normal" },
      { day: 21, type: "normal" },
      { day: 22, type: "today" },
      { day: 23, type: "normal" },
      { day: 24, type: "scheduled" },
      { day: 25, type: "normal" },
      { day: 26, type: "conflict" },
      { day: 27, type: "normal" },
      { day: 28, type: "normal" },
      { day: 29, type: "scheduled" },
      { day: 30, type: "normal" },
      { day: 31, type: "normal" },
      { day: 1, type: "normal", muted: true },
      { day: 2, type: "normal", muted: true },
      { day: 3, type: "normal", muted: true },
    ],
    mobileStrip: [
      { day: 22, type: "today" },
      { day: 24, type: "scheduled" },
      { day: 26, type: "conflict" },
      { day: 29, type: "scheduled" },
      { day: 30, type: "normal" },
    ],
  },
  queueItems: [
    {
      id: "offer-kopi-senja",
      initials: "KS",
      title: "Kopi Senja · 2 IG Reels + Story",
      mobileTitle: "Kopi Senja · 2 Reels",
      subtitle: "Rekomendasi Rp 4.800.000 · Draf Belum Dikirim",
      mobileSubtitle: "Rp 4.800.000 · Belum dikirim",
      progressLabel: "Tahap: 4/5",
      progressFilled: 6,
      progressTotal: 7,
      progressColor: "blue",
      statusLabel: "Menunggu Approval",
      mobileStatusLabel: "Pending",
      statusTone: "warning",
    },
    {
      id: "offer-glownusa",
      initials: "GN",
      title: "GlowNusa Skincare · 3 TikTok Video",
      mobileTitle: "GlowNusa Skincare",
      subtitle: "Hak pakai selamanya · Pembayaran tidak ditemukan",
      mobileSubtitle: "Indikasi hak pakai selamanya",
      progressLabel: "Risiko: 2/6",
      progressFilled: 5,
      progressTotal: 7,
      progressColor: "red",
      statusLabel: "Indikasi Risiko Tinggi",
      mobileStatusLabel: "Risiko Tinggi",
      statusTone: "destructive",
    },
    {
      id: "offer-loka-coffee",
      initials: "LC",
      title: "Loka Coffee · 1 IG Reels Review",
      mobileTitle: "Loka Coffee · 1 Reels",
      subtitle: "Disetujui · Tayang 24 Des 2026 (WIB) · Rp 3.200.000",
      mobileSubtitle: "Tayang 24 Des (WIB) · Rp 3.200.000",
      progressLabel: "Tahap: 5/5",
      progressFilled: 7,
      progressTotal: 7,
      progressColor: "green",
      statusLabel: "Deal Aktif",
      mobileStatusLabel: "Deal Aktif",
      statusTone: "success",
    },
    {
      id: "offer-nusawear",
      initials: "NW",
      title: "NusaWear Studio · 1 TikTok + Whitelisting",
      mobileTitle: "NusaWear Studio",
      subtitle: "Tawaran baru · Menunggu analisis ekstraksi & risiko",
      mobileSubtitle: "Menunggu analisis ekstraksi",
      progressLabel: "Tahap: 1/5",
      progressFilled: 2,
      progressTotal: 7,
      progressColor: "blue",
      statusLabel: "Tawaran Baru",
      mobileStatusLabel: "Baru",
      statusTone: "info",
    },
  ],
};

export async function fetchMockCreatorDashboard({ simulateState } = {}) {
  await delay(350);

  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Koneksi ke layanan CekEndorse terganggu sementara. Data server Anda tetap aman.",
      status: 503,
    });
  }

  if (simulateState === "empty") {
    return {
      ...MOCK_DASHBOARD_DATA,
      summary: {
        totalOffers: 0,
        safeOffersCount: 0,
        potentialDealValue: 0,
        highRiskCount: 0,
        pendingApprovalsCount: 0,
        evaluatedCount: 0,
        evaluatedTarget: 10,
        activeSlots: 0,
        maxSlots: 8,
      },
      queueItems: [],
    };
  }

  return MOCK_DASHBOARD_DATA;
}
