import { ApiClientError } from "@/lib/apiClient";
import { getInitials } from "@/features/dashboard/utils/dashboardMetrics";

const MOCK_OFFERS_KEY = "cekendorse_mock_offers_v3";
const MOCK_OFFER_LINK_KEY = "cekendorse_mock_offer_link";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED_MOCK_OFFERS = [
  {
    id: "offer-glownusa",
    brandName: "GlowNusa Skincare",
    title: "GlowNusa Skincare · 3 TikTok Video",
    mobileTitle: "GlowNusa Skincare",
    summary: "22 Des 2026 · Rp 4.500.000 · Hak pakai selamanya (indikasi risiko)",
    mobileSummary: "3 TikTok · Rp 4.500.000 · Hak pakai selamanya",
    category: "risk",
    statusLabel: "Risiko Tinggi",
    mobileStatusLabel: "Risiko Tinggi",
    statusTone: "destructive",
    isAnalyzed: true,
    createdAt: "2026-12-22T09:30:00.000Z",
  },
  {
    id: "offer-kopi-senja",
    brandName: "Kopi Senja",
    title: "Kopi Senja · 2 IG Reels + 3 Story",
    mobileTitle: "Kopi Senja",
    summary: "21 Des 2026 · Rekomendasi Rp 4.800.000 · Draf balasan menunggu approval",
    mobileSummary: "2 IG Reels · Rp 4.800.000 · Draf belum dikirim",
    category: "approval",
    statusLabel: "Menunggu Approval",
    mobileStatusLabel: "Pending Gate",
    statusTone: "warning",
    isAnalyzed: true,
    createdAt: "2026-12-21T14:15:00.000Z",
  },
  {
    id: "offer-loka-coffee",
    brandName: "Loka Coffee Roasters",
    title: "Loka Coffee Roasters · 1 IG Reels Review",
    mobileTitle: "Loka Coffee Roasters",
    summary: "19 Des 2026 · Rp 3.200.000 · Jadwal tayang 24 Des 2026 (WIB)",
    mobileSummary: "1 IG Reels · Rp 3.200.000 · Tayang 24 Des",
    category: "deal",
    statusLabel: "Deal Disepakati",
    mobileStatusLabel: "Deal",
    statusTone: "success",
    isAnalyzed: true,
    createdAt: "2026-12-19T11:00:00.000Z",
  },
  {
    id: "offer-nusawear",
    brandName: "NusaWear Studio",
    title: "NusaWear Studio · 1 TikTok + Whitelisting",
    mobileTitle: "NusaWear Studio",
    summary: "22 Des 2026 · Belum dianalisis · Masuk via tautan publik kreator",
    mobileSummary: "1 TikTok · Belum dianalisis",
    category: "new",
    statusLabel: "Belum Dianalisis",
    mobileStatusLabel: "Baru",
    statusTone: "info",
    isAnalyzed: false,
    createdAt: "2026-12-22T08:00:00.000Z",
  },
  {
    id: "offer-velo-drink",
    brandName: "Velo Drink",
    title: "Velo Drink · 1 TikTok Review + Link Bio",
    mobileTitle: "Velo Drink",
    summary: "18 Des 2026 · Rp 2.200.000 · Revisi tak terbatas (indikasi risiko)",
    mobileSummary: "1 TikTok · Rp 2.200.000 · Indikasi risiko",
    category: "risk",
    statusLabel: "Risiko Tinggi",
    mobileStatusLabel: "Risiko Tinggi",
    statusTone: "destructive",
    isAnalyzed: true,
    createdAt: "2026-12-18T10:20:00.000Z",
  },
  {
    id: "offer-kopi-nalar",
    brandName: "Kopi Nalar",
    title: "Kopi Nalar · 1 IG Reels + 2 Story",
    mobileTitle: "Kopi Nalar",
    summary: "17 Des 2026 · Rp 3.100.000 · Draf konfirmasi jadwal menunggu approval",
    mobileSummary: "1 IG Reels · Rp 3.100.000 · Pending Gate",
    category: "approval",
    statusLabel: "Menunggu Approval",
    mobileStatusLabel: "Pending Gate",
    statusTone: "warning",
    isAnalyzed: true,
    createdAt: "2026-12-17T15:40:00.000Z",
  },
  {
    id: "offer-sora-beauty",
    brandName: "Sora Beauty",
    title: "Sora Beauty · 3 IG Story Review",
    mobileTitle: "Sora Beauty",
    summary: "15 Des 2026 · Rp 1.800.000 · Konten sudah tayang & disetujui",
    mobileSummary: "3 IG Story · Rp 1.800.000 · Selesai",
    category: "deal",
    statusLabel: "Deal Disepakati",
    mobileStatusLabel: "Deal",
    statusTone: "success",
    isAnalyzed: true,
    createdAt: "2026-12-15T12:00:00.000Z",
  },
];

function loadStoredOffers() {
  try {
    const raw = localStorage.getItem(MOCK_OFFERS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_OFFERS_KEY, JSON.stringify(SEED_MOCK_OFFERS));
      return SEED_MOCK_OFFERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_MOCK_OFFERS;
  } catch {
    return SEED_MOCK_OFFERS;
  }
}

function saveStoredOffers(items) {
  localStorage.setItem(MOCK_OFFERS_KEY, JSON.stringify(items));
}

export async function mockListOffers({ sortOrder = "desc", simulateState } = {}) {
  await delay(300);

  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Koneksi ke layanan CekEndorse terganggu sementara. Data server Anda tetap aman.",
      status: 503,
    });
  }

  if (simulateState === "empty") {
    return [];
  }

  const items = loadStoredOffers().map((item) => ({
    ...item,
    initials: item.initials || getInitials(item.brandName || item.title),
  }));

  return items.sort((a, b) => {
    const ta = new Date(a.createdAt || 0).getTime();
    const tb = new Date(b.createdAt || 0).getTime();
    return sortOrder === "asc" ? ta - tb : tb - ta;
  });
}

export async function mockCreateOffer({ rawText, sourcePlatform }) {
  await delay(400);

  const id = crypto.randomUUID
    ? crypto.randomUUID()
    : `mock-offer-${Date.now()}`;

  const snippet = rawText.trim().slice(0, 68).replace(/\s+/g, " ");
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const created = {
    id,
    brandName: sourcePlatform || "Tawaran Baru",
    initials: getInitials(sourcePlatform || "TB"),
    title: `${sourcePlatform || "Pesan Tawaran"} · Baru Masuk`,
    mobileTitle: sourcePlatform || "Tawaran Baru",
    summary: `${dateLabel} · Belum dianalisis · ${snippet}${rawText.trim().length > 68 ? "..." : ""}`,
    mobileSummary: `${dateLabel} · Belum dianalisis`,
    rawText: rawText.trim(),
    source: "pasted",
    sourcePlatform: sourcePlatform?.trim() || null,
    category: "new",
    status: "submitted",
    statusLabel: "Belum Dianalisis",
    mobileStatusLabel: "Baru",
    statusTone: "info",
    isAnalyzed: false,
    createdAt: new Date().toISOString(),
  };

  const existing = loadStoredOffers();
  saveStoredOffers([created, ...existing]);
  return created;
}

export async function mockAnalyzeOffer(offerId) {
  await delay(500);

  const existing = loadStoredOffers();
  const updated = existing.map((item) => {
    if (item.id !== offerId) return item;
    return {
      ...item,
      isAnalyzed: true,
      category: item.category === "new" ? "approval" : item.category,
      statusLabel:
        item.statusLabel === "Belum Dianalisis"
          ? "Menunggu Approval"
          : item.statusLabel,
      mobileStatusLabel:
        item.mobileStatusLabel === "Baru"
          ? "Pending Gate"
          : item.mobileStatusLabel,
      statusTone: item.statusTone === "info" ? "warning" : item.statusTone,
    };
  });
  saveStoredOffers(updated);

  return {
    offerId,
    status: "succeeded",
  };
}

export async function mockDeleteOffer(offerId) {
  await delay(300);
  const existing = loadStoredOffers();
  saveStoredOffers(existing.filter((item) => item.id !== offerId));
  return { id: offerId, deleted: true };
}

export async function mockGetActiveOfferLink() {
  await delay(150);
  const stored = localStorage.getItem(MOCK_OFFER_LINK_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fall through
    }
  }

  return {
    id: "mock-link-1",
    token: "nadya-k7x9",
    url: `${window.location.origin}/offer/nadya-k7x9`,
    displayUrl: "cekendorse.id/offer/nadya-k7x9",
    isActive: true,
  };
}

export async function mockCreateOfferLink() {
  await delay(300);
  const suffix = Math.random().toString(36).slice(2, 6);
  const link = {
    id: `mock-link-${suffix}`,
    token: `nadya-${suffix}`,
    url: `${window.location.origin}/offer/nadya-${suffix}`,
    displayUrl: `cekendorse.id/offer/nadya-${suffix}`,
    isActive: true,
  };
  localStorage.setItem(MOCK_OFFER_LINK_KEY, JSON.stringify(link));
  return link;
}
