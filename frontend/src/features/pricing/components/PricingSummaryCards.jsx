import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";
import { CONTENT_TYPE_OPTIONS, EXCLUSIVITY_OPTIONS } from "../services/pricingMock";

function getContentLabel(type) {
  return (
    CONTENT_TYPE_OPTIONS.find((c) => c.value === type)?.label || "Konten"
  );
}

function getExclusivityLabel(fee) {
  return (
    EXCLUSIVITY_OPTIONS.find((e) => e.value === fee)?.shortLabel || "Kustom"
  );
}

/**
 * Right Column (5 cols Desktop) & Top/Middle Stack (Mobile):
 * 1. Blue-gradient Total Rekomendasi Harga card with offered budget comparison bar
 * 2. Blue-gradient (Desktop) / White (Mobile) Rincian Komponen Harga card + CTA to Approval/Draft Reply
 */
export function PricingSummaryCards({ result, form }) {
  const recommendedTotal = result?.recommendedTotal ?? 0;
  const offeredBudget = result?.offeredBudget ?? form?.offeredBudget ?? 0;
  const delta = result?.delta ?? recommendedTotal - offeredBudget;
  const deltaPct = result?.deltaPct ?? 0;

  const progressPct =
    recommendedTotal > 0
      ? Math.min(100, Math.max(8, Math.round((offeredBudget / recommendedTotal) * 100)))
      : 100;

  const comparisonLabel =
    offeredBudget > 0 && delta > 0
      ? `Tawaran ${deltaPct}% di bawah rekomendasi`
      : offeredBudget > 0 && delta < 0
        ? `Tawaran +${Math.abs(deltaPct)}% di atas rekomendasi`
        : "Sesuai rekomendasi";

  const contentLabel = getContentLabel(form.contentType);
  const exclusivityShort = getExclusivityLabel(form.exclusivityFee);

  const breakdownRows = [
    {
      key: "production",
      label: `Produksi ${form.quantity}x ${contentLabel}`,
      value: formatRupiah(result?.baseSubtotal ?? 0),
      tone: "default",
    },
    {
      key: "usage",
      label: `Hak Pakai Iklan Berbayar (${result?.usageRightsLabel || "Organik"})`,
      value:
        (result?.usageRightsFee ?? 0) > 0
          ? formatRupiah(result.usageRightsFee)
          : "Termasuk",
      tone: (result?.usageRightsFee ?? 0) > 0 ? "default" : "success",
    },
    {
      key: "exclusivity",
      label: `Eksklusivitas Kategori (${exclusivityShort})`,
      value:
        (result?.exclusivityFee ?? 0) > 0
          ? formatRupiah(result.exclusivityFee)
          : "Termasuk",
      tone: (result?.exclusivityFee ?? 0) > 0 ? "default" : "success",
    },
    {
      key: "revisions",
      label: `Batas Revisi (Maks. ${result?.includedRevisions ?? form.includedRevisions}x Minor)`,
      value:
        (result?.extraRevisionFee ?? 0) > 0
          ? `+${formatRupiah(result.extraRevisionFee)}`
          : "Termasuk",
      tone: (result?.extraRevisionFee ?? 0) > 0 ? "default" : "success",
    },
  ];

  const approvalPath = `/creator/approvals/draft?offerId=${encodeURIComponent(
    form.offerId || "offer-glownusa",
  )}&recommendedPrice=${recommendedTotal}`;

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      {/* Top Hero Card: Total Rekomendasi Harga */}
      <section
        aria-label="Total Rekomendasi Harga"
        className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 xl:p-6 text-white shadow-bento space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] font-medium text-white/85">
            Total Rekomendasi Harga
          </p>
          <span className="rounded-full bg-white/18 px-3 py-0.5 text-[11px] font-semibold text-amber-200 tabular-nums">
            {comparisonLabel}
          </span>
        </div>

        <p className="text-[32px] xl:text-[38px] font-bold tracking-[-0.03em] text-white tabular-nums leading-none">
          {formatRupiah(recommendedTotal)}
        </p>

        {offeredBudget > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[12px] text-white/85 tabular-nums">
              Tawaran masuk: {formatRupiah(offeredBudget)} · Selisih negosiasi:{" "}
              <span className="font-bold text-white">
                {delta >= 0
                  ? `+${formatRupiah(delta)}`
                  : `-${formatRupiah(Math.abs(delta))}`}
              </span>
            </p>
            <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-white transition-all duration-300"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bottom Card: Rincian Komponen Harga */}
      <section
        aria-label="Rincian Komponen Harga"
        className="flex-1 rounded-3xl bg-bg-surface lg:bg-linear-to-b lg:from-[#2563EB] lg:to-[#5492FF] p-5 xl:p-6 lg:text-white shadow-bento flex flex-col justify-between gap-5"
      >
        <div className="space-y-3.5">
          <h2 className="text-[17px] lg:text-[20px] font-bold tracking-[-0.015em] text-fg-primary lg:text-white">
            Rincian Komponen Harga
          </h2>

          <div className="space-y-2.5">
            {breakdownRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-2xl bg-brand-primary/6 lg:bg-bg-surface px-4 py-3 text-[13px] shadow-sm"
              >
                <span className="font-medium text-fg-secondary lg:text-brand-primary truncate">
                  {row.label}
                </span>
                <span
                  className={`shrink-0 font-bold tabular-nums ${
                    row.tone === "success"
                      ? "text-status-success"
                      : "text-fg-primary"
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Link to={approvalPath} className="block pt-1">
          <Button
            variant="primary"
            fullWidth
            rightIcon={ArrowRight}
            className="lg:bg-bg-surface lg:text-brand-primary lg:hover:bg-blue-50"
          >
            Bawa Angka ke Draf Balasan
          </Button>
        </Link>
      </section>
    </div>
  );
}
