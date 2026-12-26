/**
 * Desktop 2-Column KPI Summary Cards (Soft Sky-Tint + Primary Blue Gradient).
 */
export function OfferListSummaryCards({
  totalCount = 0,
  analyzedCount = 0,
  newCount = 0,
  riskCount = 0,
  approvalCount = 0,
}) {
  return (
    <div className="hidden lg:grid grid-cols-12 gap-5 mb-5">
      {/* Left: Total Tawaran Aktif (Soft Sky-Tint Card) */}
      <section
        aria-label="Total Tawaran Aktif"
        className="col-span-6 rounded-[24px] border border-white/85 bg-[linear-gradient(135deg,#E6EEF9_0%,#EFF5FD_55%,#F7FAFF_100%)] px-6 py-5 shadow-bento"
      >
        <p className="text-[12.5px] font-medium text-fg-secondary">
          Total Tawaran Aktif
        </p>
        <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-fg-primary tabular-nums leading-tight">
          {totalCount} Tawaran
        </p>
        <p className="mt-1.5 text-[12.5px] text-fg-muted tabular-nums">
          {analyzedCount} selesai dianalisis · {newCount} baru masuk
        </p>
      </section>

      {/* Right: Butuh Perhatian Segera (Primary Blue Gradient Card) */}
      <section
        aria-label="Butuh Perhatian Segera"
        className="col-span-6 rounded-[24px] bg-[linear-gradient(180deg,#2563EB_0%,#5492FF_100%)] px-6 py-5 text-white shadow-blue-cta"
      >
        <p className="text-[12.5px] font-medium text-white/85">
          Butuh Perhatian Segera
        </p>
        <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] tabular-nums leading-tight">
          {riskCount} Indikasi Risiko · {approvalCount} Gate
        </p>
        <p className="mt-1.5 text-[12.5px] text-white/90">
          Semua tautan &amp; balasan aman tertahan
        </p>
      </section>
    </div>
  );
}
