import { ApiClientError } from "@/lib/apiClient";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED_AGENT_LOGS = [
  {
    id: "log-1",
    toolName: "send_brand_reply",
    safeSummary:
      "Input aman: balasan negosiasi Rp 8.100.000 & usulan slot 29 Des ke Portal Brand GlowNusa",
    status: "succeeded",
    approvalRef: "APR-2026-091",
    timestampWib: "22 Des · 08:21 WIB",
  },
  {
    id: "log-2",
    toolName: "calculate_offer_pricing",
    safeSummary:
      "Input aman: 3 TikTok Video + Lisensi Iklan 90 hari + Eksklusivitas 30 hari (Mode Rate Card)",
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:10 WIB",
  },
  {
    id: "log-3",
    toolName: "detect_risk_flags",
    safeSummary:
      "Input aman: tawaran GlowNusa (1.240 kar) → 2 indikasi risiko tinggi ditemukan + kutipan utuh",
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:05 WIB",
  },
  {
    id: "log-4",
    toolName: "extract_offer_fields",
    safeSummary:
      'Input aman: teks tawaran GlowNusa (URL dinonaktifkan) → 6 terisi, 2 "Tidak ditemukan"',
    status: "succeeded",
    approvalRef: null,
    timestampWib: "22 Des · 08:05 WIB",
  },
  {
    id: "log-5",
    toolName: "send_brand_reply",
    safeSummary:
      "Input aman: balasan ke Portal Brand Karsa Fashion ID → gagal timeout server (tidak terkirim)",
    status: "failed",
    approvalRef: "APR-2026-086",
    timestampWib: "21 Des · 16:42 WIB",
  },
];

export async function mockListCreatorAgentLogs({ simulateState } = {}) {
  await delay(240);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat log aktivitas agen. Silakan coba lagi.",
      status: 503,
    });
  }
  if (simulateState === "empty") {
    return [];
  }
  return SEED_AGENT_LOGS;
}
