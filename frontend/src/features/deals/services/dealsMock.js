import { ApiClientError } from "@/lib/apiClient";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const DEAL_STATUS_META = {
  baru: {
    label: "Baru",
    shortLabel: "Baru",
    tone: "info",
    pillClass: "bg-white/20 text-white",
  },
  menunggu_persetujuan: {
    label: "Menunggu Persetujuan",
    shortLabel: "Menunggu",
    tone: "warning",
    pillClass: "bg-amber-400/25 text-amber-100 ring-1 ring-inset ring-amber-300/60",
  },
  nego: {
    label: "Nego",
    shortLabel: "Nego",
    tone: "warning",
    pillClass: "bg-amber-400/25 text-amber-100 ring-1 ring-inset ring-amber-300/60",
  },
  deal: {
    label: "Deal",
    shortLabel: "Deal",
    tone: "success",
    pillClass: "bg-emerald-400/25 text-emerald-100 ring-1 ring-inset ring-emerald-300/60",
  },
  ditolak: {
    label: "Ditolak",
    shortLabel: "Ditolak",
    tone: "destructive",
    pillClass: "bg-red-400/25 text-red-100 ring-1 ring-inset ring-red-300/60",
  },
  selesai: {
    label: "Selesai",
    shortLabel: "Selesai",
    tone: "success",
    pillClass: "bg-emerald-400/25 text-emerald-100 ring-1 ring-inset ring-emerald-300/60",
  },
};

export const DEAL_STATUS_ORDER = [
  "baru",
  "menunggu_persetujuan",
  "nego",
  "deal",
  "ditolak",
  "selesai",
];

const SEED_DEALS = [
  {
    id: "DL-2026-045",
    offerId: "offer-nusawear",
    brandName: "NusaWear Studio",
    deliverable: "1 TikTok + Whitelisting",
    title: "NusaWear Studio · 1 TikTok + Whitelisting",
    subtitle: "DL-2026-045 · Tenggat 04 Jan 2027 (WIB) · Menunggu tinjauan awal",
    mobileMeta: "Rp 2.800.000 · Tenggat 04 Jan 2027 (WIB)",
    mobileTimelinePreview: "Timeline: Baru → Menunggu Analisis",
    amount: 2_800_000,
    status: "baru",
    updatedAtLabel: "22 Des 2026 08:05 WIB",
    scheduleTitle: "Tenggat Tayang (Belum Dikonfirmasi)",
    scheduleDisplay: "Senin, 04 Jan 2027 · 19:00 WIB",
    scheduleNote: "Belum ada bentrok dengan jadwal Januari",
    activeReminder: "Tinjau Ekstraksi NusaWear · 23 Des 11:00 WIB",
    terms: {
      priceLabel: "Rp 2.800.000",
      usageRights: "Whitelisting (Perlu Klarifikasi)",
      paymentAndRevisions: "Belum ditemukan",
    },
    timeline: [
      {
        id: "tl-045-1",
        tone: "info",
        title: 'Tawaran Masuk (Status "Baru")',
        description:
          "Tawaran terstruktur masuk melalui tautan publik kreator tanpa menampilkan rate card pribadi.",
        timestamp: "22 Des 2026 · 08:05 WIB",
      },
    ],
  },
  {
    id: "DL-2026-043",
    offerId: "offer-kopi-senja",
    brandName: "Kopi Senja",
    deliverable: "2 IG Reels + 3 Story",
    title: "Kopi Senja · 2 IG Reels + 3 Story",
    subtitle:
      "DL-2026-043 · Tenggat 26 Des 2026 (WIB) · Menunggu Approval APR-2026-090",
    mobileMeta: "Rp 4.800.000 · Tenggat 26 Des 2026 (WIB)",
    mobileTimelinePreview: "Timeline: Baru → Harga → Menunggu Approval",
    amount: 4_800_000,
    status: "menunggu_persetujuan",
    updatedAtLabel: "21 Des 2026 16:40 WIB",
    scheduleTitle: "Jadwal Tayang (WIB)",
    scheduleDisplay: "Sabtu, 26 Des 2026 · 19:00 WIB",
    scheduleNote: "Perlu sinkronisasi dengan tawaran GlowNusa",
    activeReminder: "Cek Pelunasan 50% · 28 Des 09:00 WIB",
    terms: {
      priceLabel: "Rp 4.800.000",
      usageRights: "30 Hari Terbatas",
      paymentAndRevisions: "DP 50% · Maks 2x Minor",
    },
    timeline: [
      {
        id: "tl-043-2",
        tone: "warning",
        title: 'Menunggu Persetujuan di Approval Gate (APR-2026-090)',
        description:
          "Draf konfirmasi tarif Rp 4.800.000 tertahan aman menunggu persetujuan eksplisit Creator.",
        timestamp: "21 Des 2026 · 16:40 WIB",
      },
      {
        id: "tl-043-1",
        tone: "info",
        title: 'Tawaran Masuk (Status "Baru")',
        description:
          "Pesan tawaran dari WhatsApp berhasil diekstraksi dan dihitung rekomendasinya.",
        timestamp: "21 Des 2026 · 14:15 WIB",
      },
    ],
  },
  {
    id: "DL-2026-042",
    offerId: "offer-glownusa",
    brandName: "GlowNusa Skincare",
    deliverable: "3 TikTok Video Review",
    title: "GlowNusa Skincare · 3 TikTok Video Review",
    subtitle:
      "DL-2026-042 · Usulan tayang 29 Des 2026 (WIB) · Menunggu respons Brand",
    mobileMeta: "Rp 8.100.000 · Usulan 29 Des 2026 (WIB)",
    mobileTimelinePreview: "Timeline: Baru → Risiko → Approved → Nego",
    amount: 8_100_000,
    status: "nego",
    updatedAtLabel: "22 Des 2026 08:21 WIB",
    scheduleTitle: "Usulan Tanggal Tayang (Menunggu Brand)",
    scheduleDisplay: "Selasa, 29 Des 2026 · 19:00 WIB",
    scheduleNote: "Bebas bentrok dari jadwal Kopi Senja (26 Des)",
    activeReminder: "Follow-up Respons Brand · 24 Des 10:00 WIB",
    terms: {
      priceLabel: "Rp 8.100.000",
      usageRights: "90 Hari Terbatas",
      paymentAndRevisions: "DP 50% · Maks 2x Minor",
    },
    timeline: [
      {
        id: "tl-042-4",
        tone: "warning",
        title: 'Status berubah ke "Nego" (Balasan Terkonfirmasi)',
        description:
          "Balasan penawaran balik Rp 8.100.000 & usulan slot 29 Des terkirim ke Portal Brand via Approval APR-2026-091.",
        timestamp: "22 Des 2026 · 08:21 WIB",
      },
      {
        id: "tl-042-3",
        tone: "success",
        title: "Approval Gate Disetujui Creator (APR-2026-091)",
        description:
          "Payload revisi #2 ditinjau penuh dan disetujui secara eksplisit oleh Nadya sebelum dieksekusi backend.",
        timestamp: "22 Des 2026 · 08:20 WIB",
      },
      {
        id: "tl-042-2",
        tone: "destructive",
        title: "Ekstraksi & Indikasi Risiko Selesai (2 Tinggi)",
        description:
          "Terdeteksi indikasi hak pakai selamanya dan termin pembayaran belum jelas beserta kutipan pemicu utuh.",
        timestamp: "22 Des 2026 · 08:05 WIB",
      },
      {
        id: "tl-042-1",
        tone: "info",
        title: 'Tawaran Masuk (Status "Baru")',
        description:
          "Teks tawaran 1.240 karakter ditempel manual dari Instagram DM (URL otomatis dinonaktifkan).",
        timestamp: "22 Des 2026 · 08:02 WIB",
      },
    ],
  },
  {
    id: "DL-2026-038",
    offerId: "offer-loka-coffee",
    brandName: "Loka Coffee Roasters",
    deliverable: "1 IG Reels Review",
    title: "Loka Coffee Roasters · 1 IG Reels Review",
    subtitle:
      "DL-2026-038 · Jadwal tayang 24 Des 2026 · 19:00 WIB · DP 50% diterima",
    mobileMeta: "Rp 3.200.000 · Tayang 24 Des 19:00 WIB",
    mobileTimelinePreview: "Timeline: Baru → Approved → Deal",
    amount: 3_200_000,
    status: "deal",
    updatedAtLabel: "20 Des 2026 11:06 WIB",
    scheduleTitle: "Jadwal Tayang Terkonfirmasi (WIB)",
    scheduleDisplay: "Kamis, 24 Des 2026 · 19:00 WIB",
    scheduleNote: "Slot aman & DP 50% sudah terkonfirmasi",
    activeReminder: "Upload Draft Loka Coffee · 23 Des 14:00 WIB",
    terms: {
      priceLabel: "Rp 3.200.000",
      usageRights: "Organik Saja",
      paymentAndRevisions: "DP 50% · Maks 1x Minor",
    },
    timeline: [
      {
        id: "tl-038-3",
        tone: "success",
        title: 'Kesepakatan Disetujui Kedua Pihak (Status "Deal")',
        description:
          "Brand mengonfirmasi tarif Rp 3.200.000 dan jadwal tayang 24 Des 2026 19:00 WIB.",
        timestamp: "20 Des 2026 · 11:06 WIB",
      },
      {
        id: "tl-038-2",
        tone: "success",
        title: "Approval Gate Disetujui Creator (APR-2026-088)",
        description: "Balasan resmi terkirim & terkonfirmasi backend.",
        timestamp: "20 Des 2026 · 11:05 WIB",
      },
      {
        id: "tl-038-1",
        tone: "info",
        title: 'Tawaran Masuk (Status "Baru")',
        description: "Tawaran masuk via Email dan tidak ditemukan indikasi risiko tinggi.",
        timestamp: "19 Des 2026 · 11:00 WIB",
      },
    ],
  },
  {
    id: "DL-2026-035",
    offerId: "offer-aura-beauty",
    brandName: "Aura Beauty Promo",
    deliverable: "2 IG Reels",
    title: "Aura Beauty Promo · 2 IG Reels",
    subtitle:
      "DL-2026-035 · Ditutup 18 Des 2026 (WIB) · Indikasi permintaan OTP & DP tidak jelas",
    mobileMeta: "Rp 1.500.000 · Ditutup 18 Des 2026",
    mobileTimelinePreview: "Timeline: Baru → Risiko → Ditolak",
    amount: 1_500_000,
    status: "ditolak",
    updatedAtLabel: "18 Des 2026 15:25 WIB",
    scheduleTitle: "Status Jadwal",
    scheduleDisplay: "Dibatalkan / Tidak Dijadwalkan",
    scheduleNote: "Tawaran ditutup karena indikasi risiko tinggi",
    activeReminder: "Tidak ada pengingat aktif",
    terms: {
      priceLabel: "Rp 1.500.000 (Ditolak)",
      usageRights: "Tidak Disetujui",
      paymentAndRevisions: "Dibatalkan oleh Creator",
    },
    timeline: [
      {
        id: "tl-035-2",
        tone: "destructive",
        title: 'Tawaran Ditolak oleh Creator (Status "Ditolak")',
        description:
          "Permintaan ditutup setelah terdeteksi indikasi permintaan kode OTP dan syarat pembayaran tidak jelas.",
        timestamp: "18 Des 2026 · 15:25 WIB",
      },
      {
        id: "tl-035-1",
        tone: "info",
        title: 'Tawaran Masuk (Status "Baru")',
        description: "Teks tawaran ditempel dari Instagram DM (URL otomatis dinonaktifkan).",
        timestamp: "18 Des 2026 · 15:10 WIB",
      },
    ],
  },
  {
    id: "DL-2026-029",
    offerId: "offer-sinar-teh",
    brandName: "Sinar Teh Nusantara",
    deliverable: "1 TikTok + 2 Story",
    title: "Sinar Teh Nusantara · 1 TikTok + 2 Story",
    subtitle: "DL-2026-029 · Tayang & lunas 14 Des 2026 (WIB)",
    mobileMeta: "Rp 3.200.000 · Tayang & lunas 14 Des",
    mobileTimelinePreview: "Timeline: Baru → Deal → Selesai",
    amount: 3_200_000,
    status: "selesai",
    updatedAtLabel: "14 Des 2026 19:30 WIB",
    scheduleTitle: "Tanggal Tayang (Selesai)",
    scheduleDisplay: "Senin, 14 Des 2026 · 18:00 WIB",
    scheduleNote: "Konten sudah tayang & pelunasan 100% diterima",
    activeReminder: "Kirim Bukti Tayang · Selesai",
    terms: {
      priceLabel: "Rp 3.200.000 (Lunas)",
      usageRights: "30 Hari Terbatas",
      paymentAndRevisions: "Lunas 100% · 1x Revisi Minor",
    },
    timeline: [
      {
        id: "tl-029-2",
        tone: "success",
        title: 'Kolaborasi Selesai & Lunas (Status "Selesai")',
        description:
          "Bukti tayang 1 TikTok + 2 Story telah diserahkan dan pelunasan diterima.",
        timestamp: "14 Des 2026 · 19:30 WIB",
      },
      {
        id: "tl-029-1",
        tone: "info",
        title: 'Deal Disepakati (Status "Deal")',
        description: "Kesepakatan resmi Rp 3.200.000 tercatat di CekEndorse.",
        timestamp: "10 Des 2026 · 13:00 WIB",
      },
    ],
  },
];

export async function mockListDeals({ simulateState } = {}) {
  await delay(240);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat daftar deal dari server. Silakan coba lagi.",
      status: 503,
    });
  }
  if (simulateState === "empty") {
    return [];
  }
  return SEED_DEALS;
}

export async function mockGetDealDetail(id, { simulateState } = {}) {
  await delay(220);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat detail deal dan timeline.",
      status: 503,
    });
  }
  const found = SEED_DEALS.find((d) => d.id === id);
  if (!found) {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Deal tidak ditemukan di ruang kerja Anda.",
      status: 404,
    });
  }
  return found;
}
