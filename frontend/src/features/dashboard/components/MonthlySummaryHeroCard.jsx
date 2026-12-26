import { Link } from "react-router-dom";
import { Plus, ShieldCheck } from "lucide-react";
import { formatRupiah, formatRupiahCompact } from "../utils/dashboardMetrics";

/**
 * Soft Sky-Tint Hero Bento Card:
 * - Desktop: 3 left indicator rows + 3 overlapping Metric Orbs (Blue, Obsidian, Coral-Red).
 * - Mobile: Compact title + "+ Tawaran" pill + 2 white mini metric cards.
 */
export function MonthlySummaryHeroCard({ summary }) {
  const {
    totalOffers = 0,
    safeOffersCount = 0,
    potentialDealValue = 0,
    highRiskCount = 0,
    pendingApprovalsCount = 0,
  } = summary || {};

  return (
    <section
      aria-label="Ringkasan Tawaran Bulan Ini"
      className="rounded-[24px] border border-white/80 bg-[linear-gradient(135deg,#E6EEF9_0%,#EFF5FD_55%,#F7FAFF_100%)] p-4 sm:p-5 lg:p-6 shadow-bento"
    >
      {/* Mobile Layout */}
      <div className="lg:hidden space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
            Ringkasan Bulan Ini
          </h2>
          <Link
            to="/creator/offers/new"
            className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-blue-cta hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tawaran</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[18px] bg-bg-surface p-3.5 shadow-bento">
            <p className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary tabular-nums leading-tight">
              {formatRupiahCompact(potentialDealValue)}
            </p>
            <p className="mt-1 text-[12px] text-fg-secondary tabular-nums">
              {safeOffersCount} tawaran aman
            </p>
          </div>

          <div className="rounded-[18px] bg-bg-surface p-3.5 shadow-bento">
            <p className="text-[20px] font-bold tracking-[-0.02em] text-status-destructive tabular-nums leading-tight">
              {highRiskCount} Flag
            </p>
            <p className="mt-1 text-[12px] text-fg-secondary">
              indikasi risiko
            </p>
          </div>
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden lg:block">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-bold tracking-[-0.015em] text-fg-primary">
              Ringkasan Tawaran Bulan Ini
            </h2>
            <p className="mt-0.5 text-[13px] text-fg-muted tabular-nums">
              {totalOffers} tawaran masuk · semua ekstraksi dapat dikoreksi manual
            </p>
          </div>

          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white shadow-blue-cta"
          >
            <ShieldCheck className="h-5 w-5" />
          </span>
        </div>

        <div className="mt-5 grid grid-cols-12 items-center gap-4">
          {/* Left 3 Indicator Rows */}
          <div className="col-span-6 space-y-4">
            <div className="flex items-start gap-3">
              <span className="mt-2 h-1.5 w-6 shrink-0 rounded-full bg-brand-primary" />
              <div>
                <p className="text-[13.5px] font-semibold text-fg-primary">
                  Potensi Nilai Deal
                </p>
                <p className="text-[12.5px] text-fg-secondary tabular-nums">
                  {formatRupiah(potentialDealValue)} ({safeOffersCount} aman)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-2 h-1.5 w-6 shrink-0 rounded-full bg-red-500" />
              <div>
                <p className="text-[13.5px] font-semibold text-fg-primary">
                  Indikasi Tanda Bahaya
                </p>
                <p className="text-[12.5px] text-fg-secondary tabular-nums">
                  {highRiskCount} tawaran perlu review kutipan
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-2 h-1.5 w-6 shrink-0 rounded-full bg-bg-obsidian" />
              <div>
                <p className="text-[13.5px] font-semibold text-fg-primary">
                  Menunggu Approval Gate
                </p>
                <p className="text-[12.5px] text-fg-secondary tabular-nums">
                  {pendingApprovalsCount} balasan ditahan aman
                </p>
              </div>
            </div>
          </div>

          {/* Right 3 Overlapping Metric Orbs (fixed cluster so orbs always overlap cleanly) */}
          <div className="col-span-6 flex justify-end pr-2 select-none">
            <div className="relative h-[220px] w-[288px] shrink-0">
              {/* Large Blue Orb (white-to-blue luminous gradient) */}
              <div className="absolute right-0 top-[14px] z-10 flex h-[186px] w-[186px] flex-col items-center justify-center rounded-full border-2 border-white/90 bg-[radial-gradient(circle_at_28%_22%,#FFFFFF_0%,#E0EEFF_22%,#93C5FD_55%,#3B82F6_85%,#2563EB_100%)] text-center shadow-[0_16px_34px_rgba(37,99,235,0.22)]">
                <p className="text-[22px] font-bold tracking-[-0.02em] text-fg-primary tabular-nums">
                  {formatRupiahCompact(potentialDealValue)}
                </p>
                <p className="mt-0.5 text-[11.5px] font-medium text-fg-primary/75">
                  estimasi aman
                </p>
              </div>

              {/* Top-Left Obsidian Orb (touching/overlapping blue & coral orbs) */}
              <div className="absolute left-[18px] top-[10px] z-20 flex h-[90px] w-[90px] flex-col items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_28%_24%,#475569_0%,#1E2534_48%,#141923_100%)] text-center text-white shadow-obsidian">
                <p className="text-[15px] font-bold leading-tight tabular-nums">
                  {pendingApprovalsCount} Gate
                </p>
                <p className="text-[10.5px] text-slate-300">tertahan</p>
              </div>

              {/* Bottom-Left Coral/Red Orb (white-to-coral luminous gradient, overlapping both) */}
              <div className="absolute left-[34px] bottom-[8px] z-30 flex h-[118px] w-[118px] flex-col items-center justify-center rounded-full border-2 border-white/90 bg-[radial-gradient(circle_at_28%_24%,#FFFFFF_0%,#FEE2E2_24%,#FCA5A5_58%,#F87171_88%,#EF4444_100%)] text-center shadow-[0_12px_26px_rgba(220,38,38,0.18)]">
                <p className="text-[16px] font-bold leading-tight text-red-950 tabular-nums">
                  {highRiskCount} Flag
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-red-900">
                  risiko tinggi
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
