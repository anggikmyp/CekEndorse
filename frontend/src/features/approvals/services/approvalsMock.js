import { ApiClientError } from "@/lib/apiClient";

const MOCK_APPROVALS_KEY = "cekendorse_mock_approvals_v1";
const MOCK_DRAFT_KEY = "cekendorse_mock_agent_draft_v1";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const APPROVAL_STATUS_META = {
  pending: {
    label: "Pending (Menunggu)",
    mobileLabel: "Pending",
    tone: "warning",
  },
  approved: {
    label: "Approved (Disetujui)",
    mobileLabel: "Approved",
    tone: "success",
  },
  executing: {
    label: "Executing (Berjalan)",
    mobileLabel: "Executing",
    tone: "info",
  },
  succeeded: {
    label: "Succeeded (Berhasil)",
    mobileLabel: "Succeeded",
    tone: "success",
  },
  rejected: {
    label: "Rejected (Ditolak)",
    mobileLabel: "Rejected",
    tone: "destructive",
  },
  failed: {
    label: "Failed (Gagal)",
    mobileLabel: "Failed",
    tone: "destructive",
  },
  expired: {
    label: "Expired (Kedaluwarsa)",
    mobileLabel: "Expired",
    tone: "neutral",
  },
};

export const DEFAULT_AGENT_PLAN = {
  offerId: "offer-glownusa",
  brandName: "GlowNusa Skincare",
  recipient: "GlowNusa Skincare (Portal Brand)",
  recommendation: "Negosiasi",
  shortRecommendation: "Nego",
  reason:
    "Anggaran Rp 4.500.000 berada 44% di bawah rekomendasi Rp 8.100.000, terdapat permintaan hak pakai selamanya, dan tenggat 26 Des bentrok dengan Kopi Senja.",
  suggestedSteps: [
    "Ajukan tarif Rp 8.100.000 (atau lisensi iklan 90 hari)",
    "Usulkan tanggal tayang 29 Des 2026 (WIB)",
    "Minta kejelasan DP 50% & batas maksimal 2x revisi",
  ],
  externalActionsCount: 0,
  proposedPrice: 8_100_000,
  proposedLicense: "90 hari terbatas (bukan selamanya)",
  proposedScheduleWib: "2026-12-29 19:00 WIB",
  draftMessage:
    "Halo tim GlowNusa Skincare, terima kasih atas tawaran kolaborasi 3 video TikTok review serum barunya!\n\nSetelah meninjau detail kerja sama dan jadwal saya, saya ingin mengajukan beberapa penyesuaian:\n1. Untuk 3 video TikTok dengan hak pakai iklan berbayar terbatas 90 hari (bukan selamanya) dan eksklusivitas 30 hari, tarif yang saya ajukan adalah Rp 8.100.000.\n2. Jadwal 26 Des sudah terisi, sehingga saya usulkan tayang pada Selasa, 29 Des 2026 (WIB).\n3. Mohon konfirmasi batas revisi maksimal 2x minor dan skema DP 50% sebelum produksi.\n\nJika berkenan dengan skema ini, silakan konfirmasi melalui Portal Brand ya. Terima kasih!",
};

const SEED_APPROVALS = [
  {
    id: "APR-2026-091",
    offerId: "offer-glownusa",
    actionTitle: "Kirim Balasan Nego · GlowNusa Skincare",
    mobileTitle: "Kirim Balasan · GlowNusa",
    brandName: "GlowNusa Skincare",
    targetLabel: "Portal Brand · GlowNusa Skincare",
    impactSummary:
      "Dampak: Kirim balasan ke Portal Brand · Diajukan 22 Des 09:15 WIB",
    mobileSummary: "Kirim balasan Rp 8.100.000 ke Portal Brand",
    status: "pending",
    revision: 2,
    payloadInvalidated: true,
    invalidationNote:
      "Nominal tarif pada payload baru saja disunting dari Rp 7.800.000 menjadi Rp 8.100.000. Anda wajib meninjau ulang dan menyetujui versi payload terbaru sebelum dieksekusi.",
    createdAtLabel: "22 Des 2026 · 09:15 WIB",
    executedAtLabel: null,
    payload: {
      aksi: "send_brand_reply",
      tujuan: "GlowNusa Skincare (Portal Brand)",
      tarif_diajukan_idr: 8_100_000,
      lisensi_iklan: "90 hari terbatas (bukan selamanya)",
      usulan_jadwal_wib: "2026-12-29 19:00 WIB",
      pesan_balasan:
        "Halo tim GlowNusa Skincare, untuk 3 video TikTok + lisensi iklan 90 hari saya ajukan Rp 8.100.000 dengan jadwal tayang Selasa, 29 Des 2026 (WIB).",
    },
  },
  {
    id: "APR-2026-090",
    offerId: "offer-kopi-senja",
    actionTitle: "Kirim Konfirmasi Tarif · Kopi Senja",
    mobileTitle: "Konfirmasi Tarif · Kopi Senja",
    brandName: "Kopi Senja",
    targetLabel: "Portal Brand · Kopi Senja",
    impactSummary:
      "Dampak: Konfirmasi harga Rp 4.800.000 · Siap dieksekusi backend",
    mobileSummary: "Konfirmasi harga Rp 4.800.000 · Siap dieksekusi",
    status: "approved",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "21 Des 2026 · 16:40 WIB",
    executedAtLabel: null,
    payload: {
      aksi: "send_brand_reply",
      tujuan: "Kopi Senja (Portal Brand)",
      tarif_diajukan_idr: 4_800_000,
      lisensi_iklan: "30 hari terbatas",
      usulan_jadwal_wib: "2026-12-26 19:00 WIB",
      pesan_balasan:
        "Halo tim Kopi Senja, saya menyetujui 2 IG Reels + 3 Story dengan tarif Rp 4.800.000.",
    },
  },
  {
    id: "APR-2026-089",
    offerId: "offer-nusawear",
    actionTitle: "Kirim Usulan Jadwal · NusaWear Studio",
    mobileTitle: "Usulan Jadwal · NusaWear",
    brandName: "NusaWear Studio",
    targetLabel: "Portal Brand · NusaWear Studio",
    impactSummary:
      "Dampak: Mengirim pesan balasan ke Brand · Sedang diproses server",
    mobileSummary: "Sedang diproses server · 22 Des WIB",
    status: "executing",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "22 Des 2026 · 08:50 WIB",
    executedAtLabel: null,
    payload: {
      aksi: "send_brand_reply",
      tujuan: "NusaWear Studio (Portal Brand)",
      tarif_diajukan_idr: 3_300_000,
      lisensi_iklan: "Organik saja",
      usulan_jadwal_wib: "2026-12-29 18:00 WIB",
      pesan_balasan:
        "Halo tim NusaWear Studio, saya usulkan slot tayang 29 Des 2026 pukul 18:00 WIB.",
    },
  },
  {
    id: "APR-2026-088",
    offerId: "offer-loka-coffee",
    actionTitle: "Kirim Persetujuan Deal · Loka Coffee Roasters",
    mobileTitle: "Kirim Deal · Loka Coffee",
    brandName: "Loka Coffee Roasters",
    targetLabel: "Portal Brand · Loka Coffee Roasters",
    impactSummary:
      "Dampak: Balasan resmi terkirim & terkonfirmasi backend · 20 Des WIB",
    mobileSummary: "Terkonfirmasi terkirim oleh backend · 20 Des WIB",
    status: "succeeded",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "20 Des 2026 · 11:05 WIB",
    executedAtLabel: "20 Des 2026 · 11:06 WIB",
    payload: {
      aksi: "send_brand_reply",
      tujuan: "Loka Coffee Roasters (Portal Brand)",
      tarif_diajukan_idr: 3_200_000,
      lisensi_iklan: "Organik saja",
      usulan_jadwal_wib: "2026-12-24 19:00 WIB",
      pesan_balasan:
        "Halo tim Loka Coffee Roasters, deal 1 IG Reels Review Rp 3.200.000 saya setujui.",
    },
  },
  {
    id: "APR-2026-087",
    offerId: "offer-aura-beauty",
    actionTitle: "Kirim Tolak Tawaran · Aura Beauty Promo",
    mobileTitle: "Tolak Tawaran · Aura Beauty",
    brandName: "Aura Beauty Promo",
    targetLabel: "Portal Brand · Aura Beauty Promo",
    impactSummary:
      "Dampak: Ditolak oleh Creator sebelum eksekusi · Tidak ada pesan terkirim",
    mobileSummary: "Ditolak Creator · Tidak ada pesan terkirim",
    status: "rejected",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "19 Des 2026 · 15:20 WIB",
    executedAtLabel: "19 Des 2026 · 15:25 WIB",
    payload: {
      aksi: "send_brand_reply",
      tujuan: "Aura Beauty Promo (Portal Brand)",
      tarif_diajukan_idr: 0,
      lisensi_iklan: "Tidak disetujui",
      usulan_jadwal_wib: "-",
      pesan_balasan:
        "Mohon maaf, saya belum dapat mengambil kerja sama ini saat ini.",
    },
  },
  {
    id: "APR-2026-086",
    offerId: "offer-karsa",
    actionTitle: "Kirim Balasan · Karsa Fashion ID",
    mobileTitle: "Kirim Balasan · Karsa Fashion",
    brandName: "Karsa Fashion ID",
    targetLabel: "Portal Brand · Karsa Fashion ID",
    impactSummary:
      "Dampak: Eksekusi backend gagal (timeout). Tidak ada pesan terkirim ke Brand.",
    mobileSummary: "Eksekusi gagal (timeout) · Tidak terkirim",
    status: "failed",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "18 Des 2026 · 13:10 WIB",
    executedAtLabel: "18 Des 2026 · 13:11 WIB",
    payload: {
      aksi: "send_brand_reply",
      tujuan: "Karsa Fashion ID (Portal Brand)",
      tarif_diajukan_idr: 2_800_000,
      lisensi_iklan: "30 hari terbatas",
      usulan_jadwal_wib: "2026-12-27 19:00 WIB",
      pesan_balasan:
        "Halo tim Karsa Fashion ID, berikut penawaran balik untuk 1 IG Reels.",
    },
  },
  {
    id: "APR-2026-085",
    offerId: "offer-sinar-teh",
    actionTitle: "Kirim Nego Lama · Sinar Teh Nusantara",
    mobileTitle: "Nego Lama · Sinar Teh",
    brandName: "Sinar Teh Nusantara",
    targetLabel: "Portal Brand · Sinar Teh Nusantara",
    impactSummary:
      "Dampak: Melewati batas waktu persetujuan 24 jam · Perlu pengajuan baru",
    mobileSummary: "Kedaluwarsa (>24 jam) · Perlu pengajuan baru",
    status: "expired",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "16 Des 2026 · 10:00 WIB",
    executedAtLabel: null,
    payload: {
      aksi: "send_brand_reply",
      tujuan: "Sinar Teh Nusantara (Portal Brand)",
      tarif_diajukan_idr: 2_400_000,
      lisensi_iklan: "Organik saja",
      usulan_jadwal_wib: "2026-12-23 18:00 WIB",
      pesan_balasan:
        "Halo tim Sinar Teh Nusantara, saya ajukan penyesuaian tarif Rp 2.400.000.",
    },
  },
];

function loadApprovals() {
  try {
    const raw = localStorage.getItem(MOCK_APPROVALS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_APPROVALS_KEY, JSON.stringify(SEED_APPROVALS));
      return SEED_APPROVALS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_APPROVALS;
  } catch {
    return SEED_APPROVALS;
  }
}

function saveApprovals(items) {
  localStorage.setItem(MOCK_APPROVALS_KEY, JSON.stringify(items));
}

export function loadSavedInternalDraft() {
  try {
    const raw = localStorage.getItem(MOCK_DRAFT_KEY);
    if (!raw) return DEFAULT_AGENT_PLAN.draftMessage;
    return raw;
  } catch {
    return DEFAULT_AGENT_PLAN.draftMessage;
  }
}

export function saveInternalDraft(text) {
  localStorage.setItem(MOCK_DRAFT_KEY, String(text || ""));
}

export async function mockListApprovals({ simulateState } = {}) {
  await delay(250);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat antrean Approval Gate. Silakan coba lagi.",
      status: 503,
    });
  }
  if (simulateState === "empty") {
    return [];
  }
  return loadApprovals();
}

export async function mockGetApprovalDetail(id, { simulateState } = {}) {
  await delay(220);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat detail approval dari backend.",
      status: 503,
    });
  }
  const items = loadApprovals();
  const found = items.find((item) => item.id === id);
  if (!found) {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Data approval tidak ditemukan di ruang kerja Anda.",
      status: 404,
    });
  }
  return found;
}

export async function mockCreateApprovalFromDraft({
  offerId = "offer-glownusa",
  brandName = "GlowNusa Skincare",
  proposedPrice = 8_100_000,
  proposedLicense = "90 hari terbatas (bukan selamanya)",
  proposedScheduleWib = "2026-12-29 19:00 WIB",
  draftMessage,
}) {
  await delay(300);
  const items = loadApprovals();
  const nextNum = 92 + items.length;
  const id = `APR-2026-0${nextNum}`;
  const created = {
    id,
    offerId,
    actionTitle: `Kirim Balasan Nego · ${brandName}`,
    mobileTitle: `Kirim Balasan · ${brandName}`,
    brandName,
    targetLabel: `Portal Brand · ${brandName}`,
    impactSummary: `Dampak: Kirim balasan ke Portal Brand · Baru diajukan (WIB)`,
    mobileSummary: `Kirim balasan Rp ${new Intl.NumberFormat("id-ID").format(
      proposedPrice,
    )} ke Portal Brand`,
    status: "pending",
    revision: 1,
    payloadInvalidated: false,
    invalidationNote: null,
    createdAtLabel: "Baru saja (WIB)",
    executedAtLabel: null,
    payload: {
      aksi: "send_brand_reply",
      tujuan: `${brandName} (Portal Brand)`,
      tarif_diajukan_idr: proposedPrice,
      lisensi_iklan: proposedLicense,
      usulan_jadwal_wib: proposedScheduleWib,
      pesan_balasan: draftMessage,
    },
  };
  saveApprovals([created, ...items]);
  return created;
}

export async function mockUpdateApprovalPayload(id, nextPayload) {
  await delay(280);
  const items = loadApprovals();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Approval tidak ditemukan.",
      status: 404,
    });
  }
  const prev = items[idx];
  const prevPrice = prev.payload?.tarif_diajukan_idr;
  const nextPrice = Number(nextPayload.tarif_diajukan_idr) || 0;
  const nextRev = (prev.revision || 1) + 1;

  const updated = {
    ...prev,
    status: "pending",
    revision: nextRev,
    payloadInvalidated: true,
    invalidationNote:
      prevPrice !== nextPrice
        ? `Nominal tarif pada payload baru saja disunting dari Rp ${new Intl.NumberFormat(
            "id-ID",
          ).format(prevPrice || 0)} menjadi Rp ${new Intl.NumberFormat(
            "id-ID",
          ).format(
            nextPrice,
          )}. Anda wajib meninjau ulang dan menyetujui versi payload terbaru sebelum dieksekusi.`
        : `Payload telah disunting (Revisi #${nextRev}). Persetujuan lama otomatis tidak berlaku dan perlu persetujuan ulang.`,
    payload: {
      ...prev.payload,
      ...nextPayload,
      tarif_diajukan_idr: nextPrice,
    },
  };

  items[idx] = updated;
  saveApprovals(items);
  return updated;
}

export async function mockApproveAndExecuteApproval(id, { simulateFail = false } = {}) {
  await delay(450);
  const items = loadApprovals();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Approval tidak ditemukan.",
      status: 404,
    });
  }
  const prev = items[idx];
  if (prev.status === "expired") {
    throw new ApiClientError({
      code: "CONFLICT",
      message: "Approval sudah kedaluwarsa. Ajukan ulang dari Draf Balasan.",
      status: 409,
    });
  }
  if (prev.status === "succeeded" || prev.status === "rejected") {
    throw new ApiClientError({
      code: "CONFLICT",
      message: "Status approval sudah final dan tidak dapat dieksekusi ulang.",
      status: 409,
    });
  }

  const nowLabel = `${new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date())} WIB`;

  const updated = simulateFail
    ? {
        ...prev,
        status: "failed",
        payloadInvalidated: false,
        executedAtLabel: nowLabel,
        impactSummary:
          "Dampak: Eksekusi backend gagal (timeout). Tidak ada pesan terkirim ke Brand.",
      }
    : {
        ...prev,
        status: "succeeded",
        payloadInvalidated: false,
        executedAtLabel: nowLabel,
        impactSummary: `Dampak: Balasan resmi terkirim & terkonfirmasi backend · ${nowLabel}`,
      };

  items[idx] = updated;
  saveApprovals(items);
  return updated;
}

export async function mockRejectApproval(id) {
  await delay(300);
  const items = loadApprovals();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) {
    throw new ApiClientError({
      code: "NOT_FOUND",
      message: "Approval tidak ditemukan.",
      status: 404,
    });
  }
  const prev = items[idx];
  const updated = {
    ...prev,
    status: "rejected",
    payloadInvalidated: false,
    impactSummary:
      "Dampak: Ditolak oleh Creator sebelum eksekusi · Tidak ada pesan terkirim",
  };
  items[idx] = updated;
  saveApprovals(items);
  return updated;
}
