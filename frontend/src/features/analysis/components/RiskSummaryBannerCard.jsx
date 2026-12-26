/**
 * Desktop Primary Blue Gradient Card: "Ringkasan Indikasi Risiko" + mandatory disclaimer.
 */
export function RiskSummaryBannerCard({ riskSummary }) {
  const highCount = riskSummary?.highCount ?? 0;
  const mediumCount = riskSummary?.mediumCount ?? 0;
  const lowCount = riskSummary?.lowCount ?? 0;

  const badgeText =
    highCount > 0 || mediumCount > 0
      ? `${highCount} Tinggi · ${mediumCount} Sedang`
      : `${lowCount} Indikasi Rendah`;

  return (
    <section
      aria-label="Ringkasan Indikasi Risiko"
      className="rounded-[24px] bg-[linear-gradient(180deg,#2563EB_0%,#5492FF_100%)] p-5 text-white shadow-blue-cta space-y-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[18px] font-bold tracking-[-0.015em]">
          Ringkasan Indikasi Risiko
        </h2>
        <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold text-white tabular-nums">
          {badgeText}
        </span>
      </div>

      <p className="text-[12.5px] text-white/90 leading-5">
        Disclaimer: Indikasi/tanda bahaya di bawah ini adalah alat bantu
        peninjauan berdasarkan pola teks, bukan vonis hukum atau tuduhan
        penipuan.
      </p>
    </section>
  );
}
