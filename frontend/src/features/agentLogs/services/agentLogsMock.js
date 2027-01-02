import { ApiClientError } from "@/lib/apiClient";

const SEED_AGENT_LOGS = [
  {
    id: "log-1",
    toolName: "send_brand_reply",
    safeSummary:
      "Balasan negosiasi Rp 8.100.000 & usulan tayang 29 Des terkirim ke GlowNusa Skincare.",
    status: "succeeded",
    approvalRef: "APR-2026-091",
    timestampWib: "22 Des · 08:21 WIB",
  },
  {
    id: "log-2",
    toolName: "calculate_offer_pricing",
    safeSummary:
      "Menghitung perkiraan harga untuk 3 Video TikTok, hak pakai iklan 90 hari, dan eksklusivitas 30 hari.",
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:10 WIB",
  },
  {
    id: "log-3",
    toolName: "detect_risk_flags",
    safeSummary:
      "Menemukan 2 poin yang perlu diwaspadai beserta kutipan pesan pada tawaran GlowNusa Skincare.",
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:05 WIB",
  },
  {
    id: "log-4",
    toolName: "extract_offer_fields",
    safeSummary:
      "Merangkum pesan tawaran GlowNusa Skincare (tautan tidak dibuka otomatis): 6 bagian terisi, 2 belum disebutkan.",
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:05 WIB",
  },
  {
    id: "log-5",
    toolName: "send_brand_reply",
    safeSummary:
      "Pengiriman balasan ke Karsa Fashion ID gagal karena gangguan koneksi (pesan belum terkirim).",
    status: "failed",
    approvalRef: "APR-2026-086",
    timestampWib: "21 Des · 16:42 WIB",
  },
];

export async function mockListCreatorAgentLogs({ simulateState } = {}) {
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat riwayat bantuan asisten. Silakan coba lagi.",
      status: 503,
    });
  }
  if (simulateState === "empty") {
    return [];
  }
  return SEED_AGENT_LOGS;
}
