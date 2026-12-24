import { describe, expect, it, vi } from "vitest";
import {
  RISK_RULES_VERSION,
  runDeterministicRiskCheck,
} from "@/server/tools/check-risk";

describe("Phase B4 Deterministic Risk Rules (FR-04)", () => {
  it("marks a normal complete endorsement offer as low risk with zero high/medium flags", () => {
    const rawText =
      "Halo Sinta, kami dari Kopi Seduh Nusantara ingin mengajak kolaborasi 1 Reels dan 1 Story dengan budget Rp750.000, tayang 29 Desember 2026, hak pakai organik 30 hari, revisi maksimal 2 kali, pembayaran transfer bank H+3 setelah tayang.";

    const result = runDeterministicRiskCheck({
      rawText,
      extractedData: {
        brandName: "Kopi Seduh Nusantara",
        contentItems: [
          { type: "reels", quantity: 1 },
          { type: "story", quantity: 1 },
        ],
        budget: { amount: 750000, currency: "IDR" },
        deadline: "2026-12-29",
        usageRights: "organik 30 hari",
        revisions: 2,
        paymentTerms: "H+3 setelah tayang",
        missingFields: [],
      },
    });

    expect(result.riskLevel).toBe("low");
    expect(result.flags).toHaveLength(0);
    expect(result.rulesVersion).toBe(RISK_RULES_VERSION);
    expect(result.disclaimer).toContain("bukan vonis");
  });

  it("detects upfront payment request with verbatim triggerQuote", () => {
    const rawText =
      "Selamat! Anda terpilih endorse Rp5.000.000. Mohon transfer biaya pendaftaran Rp150.000 terlebih dahulu agar produk dikirim.";
    const result = runDeterministicRiskCheck({ rawText });

    expect(result.riskLevel).toBe("high");
    const flag = result.flags.find((f) => f.code === "upfront_payment");
    expect(flag).toBeDefined();
    expect(flag?.severity).toBe("high");
    expect(rawText.includes(flag!.triggerQuote)).toBe(true);
  });

  it("detects OTP / verification code solicitation", () => {
    const rawText =
      "Untuk aktivasi kontrak brand, tolong kirimkan kode OTP yang baru saja masuk ke SMS Anda.";
    const result = runDeterministicRiskCheck({ rawText });

    expect(result.riskLevel).toBe("high");
    const flag = result.flags.find((f) => f.code === "otp_or_credentials");
    expect(flag).toBeDefined();
    expect(rawText.includes(flag!.triggerQuote)).toBe(true);
  });

  it("detects account-linking phishing & lookalike domain WITHOUT ever fetching any URL", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const rawText =
      "Halo kak, kami manajemen Shopee Digital. Silakan hubungkan akun Instagram Anda lewat tautan konfirmasi resmi https://shopee-creator-verify.xyz/login segera!";

    const result = runDeterministicRiskCheck({ rawText });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.riskLevel).toBe("high");
    expect(result.flags.some((f) => f.code === "account_linking_phishing")).toBe(
      true,
    );
    const domainFlag = result.flags.find((f) => f.code === "lookalike_domain");
    expect(domainFlag).toBeDefined();
    expect(domainFlag?.triggerQuote).toBe(
      "https://shopee-creator-verify.xyz/login",
    );
    expect(result.urlsInspected).toContain(
      "https://shopee-creator-verify.xyz/login",
    );
    fetchSpy.mockRestore();
  });

  it("does NOT falsely flag official platform domains as lookalike domains", () => {
    const rawText =
      "Referensi produk dapat dilihat di https://shopee.co.id/produk-resmi-kami. Budget Rp600.000 untuk 1 Reels.";
    const result = runDeterministicRiskCheck({ rawText });

    expect(result.flags.some((f) => f.code === "lookalike_domain")).toBe(false);
    expect(result.riskLevel).toBe("low");
  });

  it("detects urgency pressure, broad perpetual usage rights, and missing core fields", () => {
    const rawText =
      "Slot hampir habis, wajib konfirmasi dalam 1 jam! Budget Rp500.000 termasuk hak pakai iklan tanpa batas selamanya.";
    const result = runDeterministicRiskCheck({
      rawText,
      extractedData: {
        brandName: null,
        contentItems: [],
        budget: { amount: 500000, currency: "IDR" },
        deadline: null,
        usageRights: "hak pakai iklan tanpa batas",
        revisions: null,
        paymentTerms: null,
        missingFields: ["brandName", "contentItems", "deadline", "revisions", "paymentTerms"],
      },
    });

    expect(result.riskLevel).toBe("medium");
    expect(result.flags.some((f) => f.code === "time_pressure")).toBe(true);
    expect(result.flags.some((f) => f.code === "broad_usage_rights")).toBe(true);
    expect(result.flags.some((f) => f.code === "missing_core_info")).toBe(true);
    for (const flag of result.flags) {
      expect(flag.reason.toLowerCase()).not.toContain("pasti penipu");
      expect(flag.triggerQuote.length).toBeGreaterThan(0);
    }
  });
});
