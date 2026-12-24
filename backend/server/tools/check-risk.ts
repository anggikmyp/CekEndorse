import "server-only";
import { z } from "zod";
import type { OfferExtractionResult } from "@/server/ai/schemas/extraction";
import type { RiskLevel } from "@/types/domain";

export const RISK_RULES_VERSION = "risk-rules-v1.0";

export const RISK_DISCLAIMER =
  "Hasil ini adalah sinyal risiko otomatis berdasarkan pola teks dan tautan (tanpa membuka tautan), bukan vonis bahwa pengirim pasti penipu. Lakukan verifikasi mandiri sebelum mengambil keputusan.";

export const RiskFlagSchema = z.object({
  code: z.enum([
    "upfront_payment",
    "otp_or_credentials",
    "account_linking_phishing",
    "lookalike_domain",
    "time_pressure",
    "broad_usage_rights",
    "missing_core_info",
  ]),
  severity: z.enum(["low", "medium", "high"]),
  title: z.string().min(1),
  reason: z.string().min(1),
  triggerQuote: z.string().min(1),
});

export type RiskFlag = z.infer<typeof RiskFlagSchema>;

export interface RiskAssessmentResult {
  riskLevel: RiskLevel;
  flags: RiskFlag[];
  urlsInspected: string[];
  rulesVersion: string;
  disclaimer: string;
}

interface PatternRule {
  code: RiskFlag["code"];
  severity: RiskLevel;
  title: string;
  reason: string;
  patterns: RegExp[];
}

const PATTERN_RULES: readonly PatternRule[] = [
  {
    code: "upfront_payment",
    severity: "high",
    title: "Indikasi permintaan pembayaran di awal",
    reason:
      "Tawaran menyebut permintaan biaya, deposit, uang jaminan, atau talangan dari kreator sebelum kerja sama berjalan. Pola ini sering muncul pada tawaran bermasalah; pastikan tidak mentransfer dana apa pun sebelum keabsahan brand terverifikasi.",
    patterns: [
      /\b(?:bayar|transfer|setor)\s+(?:di\s+awal|dulu|terlebih\s+dahulu|uang\s+jaminan|deposit|biaya\s+admin|biaya\s+pendaftaran)\b/i,
      /\b(?:biaya\s+(?:admin|pendaftaran|registrasi|aktivasi|verifikasi)|uang\s+jaminan|deposit\s+(?:awal|keamanan|garansi))\b/i,
      /\b(?:talang(?:in|i)\s+dulu|ongkir\s+ditanggung\s+kreator\s+dulu|upfront\s+(?:fee|payment)|registration\s+fee)\b/i,
    ],
  },
  {
    code: "otp_or_credentials",
    severity: "high",
    title: "Indikasi permintaan kode OTP atau kredensial akun",
    reason:
      "Tawaran meminta kode OTP, kode verifikasi, PIN, kata sandi, atau akses login akun. Brand resmi tidak memerlukan kode OTP atau kredensial pribadi kreator untuk kerja sama endorsement.",
    patterns: [
      /\b(?:kode\s+otp|otp|kode\s+verifikasi|verification\s+code|kode\s+masuk|kode\s+login)\b/i,
      /\b(?:kirim(?:kan)?|bagikan|berikan|sebutkan|share)\s+(?:kode|otp|pin|password|kata\s+sandi|akses\s+login)\b/i,
      /\b(?:password\s+akun|kata\s+sandi\s+akun|login\s+instagram|login\s+tiktok)\b/i,
    ],
  },
  {
    code: "account_linking_phishing",
    severity: "high",
    title: "Indikasi permintaan menghubungkan akun lewat tautan",
    reason:
      "Tawaran meminta kreator menghubungkan, menautkan, atau login akun media sosial melalui tautan tertentu. Pola ini menyerupai modus pengambilalihan akun berkedok konfirmasi kerja sama; sistem tidak membuka tautan tersebut.",
    patterns: [
      /\b(?:hubungkan|tautkan|sambungkan|koneksikan|kaitkan)\s+akun\b/i,
      /\b(?:verifikasi|konfirmasi)\s+(?:akun|kerja\s+sama|endorse(?:ment)?)\s+(?:lewat|melalui|via|di)\s+(?:link|tautan|formulir)\b/i,
      /\b(?:login|masuk|sign\s*in)\s+(?:akun\s+)?(?:lewat|melalui|via|di)\s+(?:link|tautan)\b/i,
      /\b(?:connect|bind|link)\s+(?:your\s+)?(?:social\s+|creator\s+|tiktok\s+|instagram\s+)?account\b/i,
    ],
  },
  {
    code: "time_pressure",
    severity: "medium",
    title: "Indikasi tekanan waktu atau urgensi berlebihan",
    reason:
      "Tawaran mendesak keputusan atau konfirmasi dalam waktu sangat singkat. Tekanan waktu dapat mengurangi ketelitian saat memeriksa syarat dan keabsahan pengirim.",
    patterns: [
      /\b(?:sekarang\s+juga|dalam\s+(?:\d+\s+)?(?:menit|jam)|maksimal\s+\d+\s+(?:menit|jam)|paling\s+lambat\s+\d+\s+(?:menit|jam))\b/i,
      /\b(?:hari\s+ini\s+(?:wajib|harus|terakhir)|kuota\s+(?:sangat\s+)?terbatas|slot\s+(?:hampir\s+)?habis|segera\s+konfirmasi\s+(?:sekarang|hari\s+ini))\b/i,
      /\b(?:urgent|act\s+now|within\s+\d+\s+(?:minutes?|hours?)|last\s+chance|expires?\s+in\s+\d+)\b/i,
    ],
  },
  {
    code: "broad_usage_rights",
    severity: "medium",
    title: "Hak pakai iklan atau eksklusivitas sangat luas",
    reason:
      "Tawaran meminta hak pakai iklan tanpa batas waktu, whitelisting tanpa batas, atau eksklusivitas permanen. Syarat ini berdampak besar pada nilai komersial dan sebaiknya dinegosiasikan batas durasi serta biayanya.",
    patterns: [
      /\b(?:hak\s+pakai\s+(?:iklan\s+)?(?:tanpa\s+batas|selamanya|seumur\s+hidup|permanen)|iklan\s+(?:berbayar\s+)?tanpa\s+batas)\b/i,
      /\b(?:perpetual\s+(?:usage|rights|license)|unlimited\s+(?:paid\s+)?(?:ad|ads|usage)\s+rights?|whitelisting\s+tanpa\s+batas|eksklusif\s+selamanya)\b/i,
    ],
  },
];

const URL_EXTRACT_PATTERN =
  /\b(?:https?:\/\/[^\s<>()]+|www\.[^\s<>()]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/(?:[^\s<>()]*))\b/gi;

const OFFICIAL_PLATFORM_DOMAINS: Record<string, readonly string[]> = {
  shopee: ["shopee.co.id", "shopee.com", "seller.shopee.co.id", "affiliate.shopee.co.id"],
  tiktok: ["tiktok.com", "seller-id.tiktok.com", "ads.tiktok.com", "shop.tiktok.com"],
  instagram: ["instagram.com", "about.instagram.com"],
  meta: ["meta.com", "facebook.com", "business.facebook.com"],
  tokopedia: ["tokopedia.com", "seller.tokopedia.com"],
  lazada: ["lazada.co.id", "lazada.com"],
  whatsapp: ["whatsapp.com", "wa.me"],
  google: ["google.com", "docs.google.com", "forms.gle", "drive.google.com"],
  bca: ["bca.co.id", "klikbca.com"],
  mandiri: ["bankmandiri.co.id"],
  bri: ["bri.co.id"],
};

const SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "s.id",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "t.ly",
  "rebrand.ly",
]);

const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "icu",
  "site",
  "online",
  "buzz",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "vip",
  "work",
]);

function extractExactSnippet(rawText: string, matchIndex: number, matchLength: number): string {
  const start = Math.max(0, matchIndex - 20);
  const end = Math.min(rawText.length, matchIndex + matchLength + 30);
  const snippet = rawText.slice(start, end).replace(/\s+/g, " ").trim();
  // Ensure the exact matched text is preserved verbatim; if whitespace collapsing changed it, return the exact match.
  const exactMatch = rawText.slice(matchIndex, matchIndex + matchLength).trim();
  if (rawText.includes(snippet) && snippet.length > 0) {
    return snippet;
  }
  return exactMatch;
}

function parseHostnameWithoutFetching(rawUrl: string): string | null {
  const cleaned = rawUrl.replace(/[.,;:!?)'"]+$/, "");
  const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(withScheme);
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function isOfficialDomain(hostname: string, officialList: readonly string[]): boolean {
  return officialList.some(
    (official) => hostname === official || hostname.endsWith(`.${official}`),
  );
}

function inspectUrlString(rawUrl: string): { suspicious: boolean; reason?: string } {
  const hostname = parseHostnameWithoutFetching(rawUrl);
  if (!hostname) return { suspicious: false };

  // Raw IP address URL
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
    return {
      suspicious: true,
      reason: `Tautan menggunakan alamat IP langsung (${hostname}) alih-alih domain resmi. Jangan membuka tautan sebelum diverifikasi melalui kanal resmi.`,
    };
  }

  // Brand/platform impersonation (e.g. shopee-creator-verify.xyz or tiktok-partner.site)
  for (const [brandKey, officialDomains] of Object.entries(OFFICIAL_PLATFORM_DOMAINS)) {
    if (hostname.includes(brandKey) && !isOfficialDomain(hostname, officialDomains)) {
      return {
        suspicious: true,
        reason: `Domain "${hostname}" menyerupai nama platform "${brandKey}" tetapi bukan domain resmi (${officialDomains.join(", ")}). Sistem hanya memeriksa alamat secara teks tanpa membuka tautan.`,
      };
    }
  }

  // Shortened URL hiding final destination
  if (SHORTENER_HOSTS.has(hostname)) {
    return {
      suspicious: true,
      reason: `Tautan menggunakan pemendek URL (${hostname}) yang menyembunyikan alamat tujuan asli. Minta alamat resmi lengkap sebelum membuka apa pun.`,
    };
  }

  // Suspicious TLD paired with verification/collab/login keywords in host or path
  const tld = hostname.split(".").pop() ?? "";
  if (
    SUSPICIOUS_TLDS.has(tld) &&
    /(?:verify|verif|login|signin|akun|account|partner|collab|endorse|konfirmasi|claim|reward)/i.test(
      rawUrl,
    )
  ) {
    return {
      suspicious: true,
      reason: `Tautan menggunakan domain berisiko (.${tld}) dengan kata kunci verifikasi/login. Jangan memasukkan kredensial pada tautan yang belum diverifikasi.`,
    };
  }

  return { suspicious: false };
}

/**
 * Deterministic rule-based risk analysis (FR-04, Phase B4.1).
 *
 * SECURITY:
 * - NEVER fetches or opens any URL found in the text.
 * - Every flag includes a verbatim triggerQuote from the input text.
 * - Never declares a sender is definitively a scammer.
 */
export function runDeterministicRiskCheck(params: {
  rawText: string;
  extractedData?: OfferExtractionResult | null;
}): RiskAssessmentResult {
  const { rawText, extractedData } = params;
  const flags: RiskFlag[] = [];
  const urlsInspected: string[] = [];

  // 1. Pattern rules on raw offer text (untrusted data treated strictly as string)
  for (const rule of PATTERN_RULES) {
    for (const pattern of rule.patterns) {
      const match = pattern.exec(rawText);
      if (match && match.index !== undefined) {
        flags.push({
          code: rule.code,
          severity: rule.severity,
          title: rule.title,
          reason: rule.reason,
          triggerQuote: extractExactSnippet(rawText, match.index, match[0].length),
        });
        break;
      }
    }
  }

  // 2. Static URL / lookalike domain inspection (strictly string-only, NEVER fetches URL)
  const urlMatches = rawText.matchAll(URL_EXTRACT_PATTERN);
  let lookalikeFlagged = false;
  for (const match of urlMatches) {
    const rawUrl = match[0].replace(/[.,;:!?)'"]+$/, "");
    if (!rawUrl || urlsInspected.includes(rawUrl)) continue;
    urlsInspected.push(rawUrl);

    if (!lookalikeFlagged) {
      const inspection = inspectUrlString(rawUrl);
      if (inspection.suspicious && inspection.reason) {
        lookalikeFlagged = true;
        flags.push({
          code: "lookalike_domain",
          severity: "high",
          title: "Tautan atau domain mencurigakan / mirip situs resmi",
          reason: inspection.reason,
          triggerQuote: rawUrl,
        });
      }
    }
  }

  // 3. Missing core offer fields signal
  if (extractedData) {
    const coreFields = [
      { key: "budget", label: "anggaran" },
      { key: "deadline", label: "tanggal tayang/tenggat" },
      { key: "usageRights", label: "hak pakai" },
      { key: "paymentTerms", label: "cara pembayaran" },
      { key: "contentItems", label: "jenis & jumlah konten" },
    ];
    const missingLabels = coreFields
      .filter((f) => extractedData.missingFields.includes(f.key))
      .map((f) => f.label);

    if (missingLabels.length > 0) {
      const quoteSource = rawText.trim().slice(0, 120).trim() || "(teks tawaran kosong)";
      flags.push({
        code: "missing_core_info",
        severity: missingLabels.length >= 3 ? "medium" : "low",
        title: "Informasi inti tawaran belum lengkap",
        reason: `Informasi penting berikut belum tercantum secara jelas: ${missingLabels.join(", ")}. Sebaiknya minta kejelasan tertulis sebelum menyetujui kerja sama.`,
        triggerQuote: quoteSource,
      });
    }
  }

  const hasHigh = flags.some((f) => f.severity === "high");
  const hasMedium = flags.some((f) => f.severity === "medium");
  const riskLevel: RiskLevel = hasHigh ? "high" : hasMedium ? "medium" : "low";

  return {
    riskLevel,
    flags,
    urlsInspected,
    rulesVersion: RISK_RULES_VERSION,
    disclaimer: RISK_DISCLAIMER,
  };
}
