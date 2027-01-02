import { ApiClientError } from "@/lib/apiClient";

const MOCK_DETAILS_KEY = "cekendorse_mock_offer_details_v1";
const MOCK_OFFERS_KEY = "cekendorse_mock_offers_v2";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED_OFFER_DETAILS = {
  "offer-glownusa": {
    id: "offer-glownusa",
    analysisStatus: "succeeded",
    rawText:
      "Halo Kak Nadya! Kami dari tim GlowNusa Skincare tertarik mengajak kolaborasi 3 video TikTok review serum baru kami. Budget Rp 4.500.000 all-in ya kak, jadwal tayang paling lambat 26 Desember 2026. Untuk materinya kami minta hak pakai penuh selamanya untuk iklan berbayar tanpa biaya tambahan, dan detail termin pembayaran akan dibahas setelah video tayang. Brief lengkap ada di: https://glownusa-promo.example/brief-2026",
    extracted: {
      brandName: "GlowNusa Skincare",
      contentType: "TikTok Video Review",
      contentQuantity: "3 video",
      budgetDisplay: "Rp 4.500.000 (all-in)",
      budgetAmount: 4500000,
      deadline: "26 Des 2026 (Bentrok)",
      hasScheduleConflict: true,
      usageRights: "Selamanya (Iklan Berbayar)",
      hasUsageRisk: true,
      revisions: null,
      paymentTerms: null,
    },
    riskSummary: {
      highCount: 2,
      mediumCount: 1,
      lowCount: 0,
    },
    riskFlags: [
      {
        id: "rf-1",
        severity: "high",
        title: "Indikasi Tinggi · Hak Pakai & Iklan Berbayar",
        mobileTitle: "Indikasi Tinggi · Hak Pakai Selamanya",
        reason:
          "Permintaan hak pakai selamanya tanpa biaya kompensasi tambahan berisiko merugikan nilai lisensi Anda.",
        quote:
          "kami minta hak pakai penuh selamanya untuk iklan berbayar tanpa biaya tambahan",
      },
      {
        id: "rf-2",
        severity: "high",
        title: "Indikasi Tinggi · Termin Pembayaran Tidak Jelas",
        mobileTitle: "Indikasi Tinggi · Termin Pembayaran Tidak Jelas",
        reason:
          "Belum ada kejelasan DP atau tenggat pelunasan sebelum konten ditayangkan.",
        quote: "detail termin pembayaran akan dibahas setelah video tayang",
      },
      {
        id: "rf-3",
        severity: "medium",
        title: "Indikasi Sedang · Batas Revisi Tidak Disebutkan",
        mobileTitle: "Indikasi Sedang · Batas Revisi Kosong",
        reason:
          "Jumlah revisi belum tertulis di pesan; pastikan batas maksimal revisi disepakati sebelum deal.",
        quote: "Budget Rp 4.500.000 all-in ya kak",
      },
    ],
  },
  "offer-kopi-senja": {
    id: "offer-kopi-senja",
    analysisStatus: "succeeded",
    rawText:
      "Halo kak, kami dari Kopi Senja Nusantara ingin ajak kerja sama 2x IG Reels + 3 Story untuk launching menu Januari. Budget Rp 4.800.000, tayang 30 Des 2026, hak pakai organik 30 hari, revisi maks 2x, pembayaran DP 50% sebelum produksi.",
    extracted: {
      brandName: "Kopi Senja Nusantara",
      contentType: "Instagram Reels + Story",
      contentQuantity: "2 Reels + 3 Story",
      budgetDisplay: "Rp 4.800.000",
      budgetAmount: 4800000,
      deadline: "30 Des 2026 (WIB)",
      hasScheduleConflict: false,
      usageRights: "30 Hari Organik",
      hasUsageRisk: false,
      revisions: "Maks. 2 kali",
      paymentTerms: "DP 50% sebelum produksi",
    },
    riskSummary: {
      highCount: 0,
      mediumCount: 0,
      lowCount: 1,
    },
    riskFlags: [
      {
        id: "rf-ks-1",
        severity: "low",
        title: "Indikasi Rendah · Struktur Tawaran Lengkap",
        mobileTitle: "Indikasi Rendah · Tawaran Lengkap",
        reason:
          "Seluruh field inti termasuk DP, batas revisi, dan durasi hak pakai tercantum jelas.",
        quote:
          "hak pakai organik 30 hari, revisi maks 2x, pembayaran DP 50% sebelum produksi",
      },
    ],
  },
  "offer-loka-coffee": {
    id: "offer-loka-coffee",
    analysisStatus: "succeeded",
    rawText:
      "Hi Nadya, Loka Coffee Roasters ingin kolaborasi 1x IG Reels Review untuk varian seasonal. Budget Rp 3.200.000, tayang 24 Des 2026 (WIB), hak pakai 14 hari organik, 1x revisi, pelunasan H+7 setelah tayang.",
    extracted: {
      brandName: "Loka Coffee Roasters",
      contentType: "Instagram Reels Review",
      contentQuantity: "1 video",
      budgetDisplay: "Rp 3.200.000",
      budgetAmount: 3200000,
      deadline: "24 Des 2026 (WIB)",
      hasScheduleConflict: false,
      usageRights: "14 Hari Organik",
      hasUsageRisk: false,
      revisions: "1 kali",
      paymentTerms: "Pelunasan H+7 setelah tayang",
    },
    riskSummary: {
      highCount: 0,
      mediumCount: 0,
      lowCount: 1,
    },
    riskFlags: [
      {
        id: "rf-lc-1",
        severity: "low",
        title: "Indikasi Rendah · Deal Disepakati",
        mobileTitle: "Indikasi Rendah · Aman",
        reason:
          "Ketentuan konten, jadwal, revisi, dan pembayaran sudah jelas.",
        quote: "hak pakai 14 hari organik, 1x revisi, pelunasan H+7 setelah tayang",
      },
    ],
  },
  "offer-nusawear": {
    id: "offer-nusawear",
    analysisStatus: "not_analyzed",
    rawText:
      "Halo Nadya, kami dari NusaWear Studio mau ajak kolaborasi 1 TikTok + Whitelisting untuk koleksi akhir tahun. Mohon info rate card dan ketersediaan jadwal minggu depan.",
    extracted: {
      brandName: "NusaWear Studio",
      contentType: null,
      contentQuantity: null,
      budgetDisplay: null,
      budgetAmount: null,
      deadline: null,
      hasScheduleConflict: false,
      usageRights: null,
      hasUsageRisk: false,
      revisions: null,
      paymentTerms: null,
    },
    riskSummary: {
      highCount: 0,
      mediumCount: 0,
      lowCount: 0,
    },
    riskFlags: [],
  },
};

function loadDetailsMap() {
  try {
    const raw = localStorage.getItem(MOCK_DETAILS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveDetailsMap(map) {
  localStorage.setItem(MOCK_DETAILS_KEY, JSON.stringify(map));
}

function findCreatedMockOffer(offerId) {
  try {
    const raw = localStorage.getItem(MOCK_OFFERS_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return list.find((item) => item.id === offerId) || null;
  } catch {
    return null;
  }
}

export async function mockGetOfferAnalysisDetail(offerId, { simulateState } = {}) {
  if (simulateState === "not_found") {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan atau Anda tidak memiliki akses.",
      status: 404,
    });
  }

  const storedMap = loadDetailsMap();
  let detail = storedMap[offerId] || SEED_OFFER_DETAILS[offerId];

  if (!detail) {
    const created = findCreatedMockOffer(offerId);
    if (!created) {
      throw new ApiClientError({
        code: "NOT_FOUND",
        message: "Tawaran tidak ditemukan atau Anda tidak memiliki akses.",
        status: 404,
      });
    }

    detail = {
      id: created.id,
      analysisStatus: created.isAnalyzed ? "succeeded" : "not_analyzed",
      rawText: created.rawText || created.summary || "",
      extracted: {
        brandName: created.brandName || null,
        contentType: created.isAnalyzed ? "Konten Endorse" : null,
        contentQuantity: created.isAnalyzed ? "1 konten" : null,
        budgetDisplay: null,
        budgetAmount: null,
        deadline: null,
        hasScheduleConflict: false,
        usageRights: null,
        hasUsageRisk: false,
        revisions: null,
        paymentTerms: null,
      },
      riskSummary: {
        highCount: 0,
        mediumCount: created.isAnalyzed ? 1 : 0,
        lowCount: 0,
      },
      riskFlags: created.isAnalyzed
        ? [
            {
              id: `rf-${created.id}`,
              severity: "medium",
              title: "Indikasi Sedang · Informasi Inti Belum Lengkap",
              mobileTitle: "Indikasi Sedang · Info Belum Lengkap",
              reason:
                "Beberapa field inti (anggaran, batas revisi, atau termin pembayaran) tidak ditemukan di pesan asli.",
              quote: (created.rawText || created.summary || "").slice(0, 120),
            },
          ]
        : [],
    };
  }

  if (simulateState === "failed") {
    return { ...detail, analysisStatus: "failed" };
  }
  if (simulateState === "not_analyzed") {
    return { ...detail, analysisStatus: "not_analyzed" };
  }

  return detail;
}

export async function mockRunOfferAnalysisDetail(offerId) {
  await delay(650);

  const current = await mockGetOfferAnalysisDetail(offerId);
  const analyzed = {
    ...current,
    analysisStatus: "succeeded",
    extracted: {
      ...current.extracted,
      brandName: current.extracted.brandName || "NusaWear Studio",
      contentType: current.extracted.contentType || "TikTok Video + Whitelisting",
      contentQuantity: current.extracted.contentQuantity || "1 video",
      usageRights: current.extracted.usageRights || "Whitelisting (Durasi tidak disebut)",
      hasUsageRisk: true,
    },
    riskSummary: {
      highCount: current.riskSummary.highCount || 0,
      mediumCount: Math.max(1, current.riskSummary.mediumCount || 0),
      lowCount: current.riskSummary.lowCount || 0,
    },
    riskFlags:
      current.riskFlags.length > 0
        ? current.riskFlags
        : [
            {
              id: `rf-run-${offerId}`,
              severity: "medium",
              title: "Indikasi Sedang · Anggaran & Durasi Whitelisting Belum Disebutkan",
              mobileTitle: "Indikasi Sedang · Info Inti Belum Lengkap",
              reason:
                "Pesan menyebut whitelisting namun belum mencantumkan anggaran, batas revisi, dan durasi hak pakai.",
              quote: current.rawText.slice(0, 140),
            },
          ],
  };

  const map = loadDetailsMap();
  map[offerId] = analyzed;
  saveDetailsMap(map);
  return analyzed;
}

export async function mockSaveOfferCorrections(offerId, extracted) {
  await delay(350);

  const current = await mockGetOfferAnalysisDetail(offerId);
  const updated = {
    ...current,
    extracted: {
      ...current.extracted,
      ...extracted,
    },
  };

  const map = loadDetailsMap();
  map[offerId] = updated;
  saveDetailsMap(map);

  // Sync updated brandName back to Offer List mock storage if present
  try {
    const rawList = localStorage.getItem(MOCK_OFFERS_KEY);
    if (rawList) {
      const list = JSON.parse(rawList);
      if (Array.isArray(list)) {
        const nextList = list.map((item) => {
          if (item.id !== offerId) return item;
          const nextBrand = extracted.brandName || item.brandName;
          return {
            ...item,
            brandName: nextBrand,
            mobileTitle: nextBrand,
            title: extracted.contentType
              ? `${nextBrand} · ${extracted.contentType}`
              : item.title,
          };
        });
        localStorage.setItem(MOCK_OFFERS_KEY, JSON.stringify(nextList));
      }
    }
  } catch {
    // ignore storage sync error
  }

  return updated;
}

/**
 * Stateless client-side preview analysis ("Analisis Saja"):
 * Does NOT write to localStorage or Daftar Tawaran.
 */
export async function mockPreviewOfferAnalysis({
  rawText = "",
  sourcePlatform = "",
}) {
  await delay(550);

  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Heuristic brand name extraction
  const brandMatch =
    text.match(/(?:dari\s+(?:tim\s+)?|brand\s+)([A-Z][A-Za-z0-9&.\s]{2,28})/i) ||
    text.match(/^([A-Z][A-Za-z0-9&.\s]{2,24})\b/);
  const brandName = brandMatch?.[1]?.trim() || "Brand (Pratinjau)";

  // Heuristic budget extraction
  const budgetMatch = text.match(/Rp\.?\s?([\d.,]+)(?:\s*(juta|jt|ribu|rb))?/i);
  let budgetAmount = null;
  let budgetDisplay = null;
  if (budgetMatch) {
    const rawNum = Number(budgetMatch[1].replace(/\./g, "").replace(/,/g, "."));
    const unit = (budgetMatch[2] || "").toLowerCase();
    if (!Number.isNaN(rawNum) && rawNum > 0) {
      if (unit === "juta" || unit === "jt") {
        budgetAmount = Math.round(rawNum * 1_000_000);
      } else if (unit === "ribu" || unit === "rb") {
        budgetAmount = Math.round(rawNum * 1_000);
      } else {
        budgetAmount = Math.round(rawNum);
      }
      budgetDisplay = `Rp ${new Intl.NumberFormat("id-ID").format(budgetAmount)}`;
    }
  }

  // Heuristic content type & quantity
  const contentMatch = text.match(
    /(\d+\s*(?:x\s*)?(?:video\s+)?(?:tiktok|ig\s*reels|reels|story|stories|youtube\s*shorts|shorts|post|feed)[^.,;\n]{0,24})/i,
  );
  const contentType = contentMatch?.[1]?.trim() || (sourcePlatform || null);
  const qtyMatch = text.match(/(\d+)\s*(?:x\s*)?(?:video|reels|story|post|konten)/i);
  const contentQuantity = qtyMatch ? `${qtyMatch[1]} konten` : null;

  // Heuristic risk detection with exact verbatim quotes
  const riskFlags = [];
  const sentences = text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const findQuote = (regex) =>
    sentences.find((s) => regex.test(s)) || text.slice(0, 140);

  const hasPerpetualUsage =
    /selamanya|perpetual|seumur hidup|iklan berbayar|whitelisting|boost/i.test(
      lower,
    );
  if (hasPerpetualUsage) {
    riskFlags.push({
      id: "rf-preview-usage",
      severity: "high",
      title: "Indikasi Tinggi · Hak Pakai & Iklan Berbayar",
      mobileTitle: "Indikasi Tinggi · Hak Pakai / Iklan",
      reason:
        "Pesan menyebut hak pakai panjang, whitelisting, atau iklan berbayar. Pastikan durasi dan biaya lisensi disepakati terpisah.",
      quote: findQuote(
        /selamanya|perpetual|seumur hidup|iklan berbayar|whitelisting|boost/i,
      ),
    });
  }

  const hasPaymentCue = /dp\s*\d+|termin|pelunasan|dibayar|transfer/i.test(lower);
  const hasUnclearPayment =
    /setelah\s+(?:video\s+)?tayang|dibahas\s+(?:nanti|setelah)/i.test(lower) ||
    !hasPaymentCue;
  if (hasUnclearPayment) {
    riskFlags.push({
      id: "rf-preview-payment",
      severity: /setelah\s+(?:video\s+)?tayang|dibahas/i.test(lower)
        ? "high"
        : "medium",
      title: "Indikasi Risiko · Termin Pembayaran Belum Jelas",
      mobileTitle: "Termin Pembayaran Belum Jelas",
      reason:
        "Belum ada kejelasan DP atau tenggat pelunasan yang tertulis secara eksplisit di pesan.",
      quote: findQuote(/pembayaran|termin|bayar|budget|rp/i),
    });
  }

  const hasRevisionCue = /revisi/i.test(lower);
  const hasUnlimitedRevision = /revisi\s*(?:tak\s*terbatas|unlimited|bebas|sepuasnya)/i.test(
    lower,
  );
  if (hasUnlimitedRevision || !hasRevisionCue) {
    riskFlags.push({
      id: "rf-preview-revision",
      severity: hasUnlimitedRevision ? "high" : "medium",
      title: hasUnlimitedRevision
        ? "Indikasi Tinggi · Revisi Tak Terbatas"
        : "Indikasi Sedang · Batas Revisi Tidak Disebutkan",
      mobileTitle: hasUnlimitedRevision
        ? "Revisi Tak Terbatas"
        : "Batas Revisi Kosong",
      reason: hasUnlimitedRevision
        ? "Permintaan revisi tanpa batas berisiko memakan waktu produksi berlebih."
        : "Jumlah revisi belum tertulis di pesan; pastikan batas maksimal revisi disepakati sebelum deal.",
      quote: findQuote(/revisi|budget|all-in|konten/i),
    });
  }

  if (riskFlags.length === 0) {
    riskFlags.push({
      id: "rf-preview-low",
      severity: "low",
      title: "Indikasi Rendah · Tidak Ada Tanda Bahaya Menonjol",
      mobileTitle: "Indikasi Rendah",
      reason:
        "Struktur pesan terlihat cukup jelas, namun tetap tinjau ulang seluruh rincian sebelum menyetujui kerja sama.",
      quote: text.slice(0, 140),
    });
  }

  const highCount = riskFlags.filter((f) => f.severity === "high").length;
  const mediumCount = riskFlags.filter((f) => f.severity === "medium").length;
  const lowCount = riskFlags.filter((f) => f.severity === "low").length;

  return {
    id: "preview",
    isPreviewOnly: true,
    sourcePlatform: sourcePlatform || "",
    analysisStatus: "succeeded",
    rawText: text,
    extracted: {
      brandName,
      contentType,
      contentQuantity,
      budgetDisplay,
      budgetAmount,
      deadline: null,
      hasScheduleConflict: false,
      usageRights: hasPerpetualUsage ? "Perlu klarifikasi hak pakai" : null,
      hasUsageRisk: hasPerpetualUsage,
      revisions: hasUnlimitedRevision ? "Tak terbatas" : null,
      paymentTerms: null,
    },
    riskSummary: {
      highCount,
      mediumCount,
      lowCount,
    },
    riskFlags,
  };
}
