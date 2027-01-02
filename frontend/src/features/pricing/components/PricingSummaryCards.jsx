import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AnimatedRupiah } from "@/components/ui/AnimatedRupiah";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";
import {
  CONTENT_TYPE_OPTIONS,
  EXCLUSIVITY_OPTIONS,
} from "../services/pricingMock";

function getContentLabel(type) {
  return CONTENT_TYPE_OPTIONS.find((c) => c.value === type)?.label || "Konten";
}

function getExclusivityLabel(fee) {
  return (
    EXCLUSIVITY_OPTIONS.find((e) => e.value === fee)?.shortLabel || "Kustom"
  );
}

/**
 * Right Column (5 cols Desktop) & Top/Middle Stack (Mobile):
 * 1. Blue-gradient Perkiraan Harga yang Disarankan hero card with comparison bar
 * 2. Clean White Rincian Perhitungan card with hairlined rows + CTA to Draft Reply
 */
export function PricingSummaryCards({ result, form }) {
  const recommendedTotal = result?.recommendedTotal ?? 0;
  const offeredBudget = result?.offeredBudget ?? form?.offeredBudget ?? 0;
  const delta = result?.delta ?? recommendedTotal - offeredBudget;
  const deltaPct = result?.deltaPct ?? 0;

  const progressPct =
    recommendedTotal > 0
      ? Math.min(
          100,
          Math.max(8, Math.round((offeredBudget / recommendedTotal) * 100)),
        )
      : 100;

  const comparisonLabel =
    offeredBudget > 0 && delta > 0
      ? `${Math.abs(deltaPct)}% di bawah saran`
      : offeredBudget > 0 && delta < 0
        ? `+${Math.abs(deltaPct)}% di atas saran`
        : "Sesuai saran";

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
      label: `Hak Pakai (${result?.usageRightsLabel || "Organik"})`,
      value:
        (result?.usageRightsFee ?? 0) > 0
          ? formatRupiah(result.usageRightsFee)
          : "Termasuk",
      tone: (result?.usageRightsFee ?? 0) > 0 ? "default" : "success",
    },
    {
      key: "exclusivity",
      label: `Larangan Kompetitor (${exclusivityShort})`,
      value:
        (result?.exclusivityFee ?? 0) > 0
          ? formatRupiah(result.exclusivityFee)
          : "Termasuk",
      tone: (result?.exclusivityFee ?? 0) > 0 ? "default" : "success",
    },
    {
      key: "revisions",
      label: `Batas Revisi (Maks. ${result?.includedRevisions ?? form.includedRevisions}x)`,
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
    <div className="flex flex-col gap-5 lg:h-full">
      {/* Top Blue Hero Card: Perkiraan Harga yang Disarankan */}
      <section
        aria-label="Perkiraan Harga yang Disarankan"
        className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-white/85">
            Harga yang Disarankan
          </p>
          <span className="rounded-full bg-white/18 px-3 py-0.5 text-[11.5px] font-semibold text-white tabular-nums">
            {comparisonLabel}
          </span>
        </div>

        <p className="text-[34px] xl:text-[38px] font-bold tracking-[-0.03em] text-white tabular-nums leading-none">
          <AnimatedRupiah value={recommendedTotal} />
        </p>

        {offeredBudget > 0 && (
          <div className="space-y-2 border-t border-white/15 pt-3.5">
            <div className="flex items-center justify-between text-[12px] text-white/85 tabular-nums">
              <span>Tawaran masuk: {formatRupiah(offeredBudget)}</span>
              <span className="font-bold text-white">
                Selisih:{" "}
                {delta >= 0
                  ? `+${formatRupiah(delta)}`
                  : `-${formatRupiah(Math.abs(delta))}`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-white transition-all duration-300"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bottom Clean White Card: Rincian Perhitungan (Zero nested boxes) */}
      <section
        aria-label="Rincian Perhitungan"
        className="flex-1 rounded-3xl bg-white p-6 shadow-bento flex flex-col justify-between gap-5"
      >
        <div>
          <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-fg-primary">
            Rincian Perhitungan
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            Komponen yang membentuk perkiraan harga di atas.
          </p>

          <dl className="mt-4 divide-y divide-border-default/60 border-t border-border-default/60">
            {breakdownRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-3.5 text-[13.5px] last:pb-0"
              >
                <dt className="text-fg-secondary truncate">{row.label}</dt>
                <dd
                  className={`shrink-0 font-bold tabular-nums ${
                    row.tone === "success"
                      ? "text-status-success"
                      : "text-fg-primary"
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <Link to={approvalPath} className="block pt-1">
          <Button variant="primary" fullWidth rightIcon={ArrowRight}>
            Gunakan di Draf Balasan
          </Button>
        </Link>
      </section>
    </div>
  );
}
