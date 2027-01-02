import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";

/**
 * White Bento Card: Quick Review summary for Approval Gate (human-in-the-loop).
 */
export function ApprovalGateQuickCard({
  pendingCount = 0,
  topPendingItem = null,
}) {
  return (
    <section
      aria-label="Antrean Approval Gate"
      className="rounded-3xl bg-bg-surface p-4 lg:p-5 text-fg-primary shadow-bento flex flex-col justify-between gap-3"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
              Approval Gate · Manual
            </p>
            <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.015em] text-fg-primary tabular-nums leading-snug">
              {pendingCount > 0
                ? `${pendingCount} Aksi Tertahan Aman`
                : "Semua Aksi Sudah Ditinjau"}
            </h2>
          </div>

          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-bg-bento-tint text-brand-primary"
          >
            <ShieldCheck className="h-4 w-4" />
          </span>
        </div>

        <div className="rounded-xl bg-bg-subtle px-3.5 py-2.5">
          {pendingCount > 0 && topPendingItem ? (
            <>
              <p className="truncate text-[12.5px] font-semibold text-fg-primary">
                {topPendingItem.title}
              </p>
              <p className="mt-0.5 truncate text-[11.5px] text-fg-muted tabular-nums">
                {topPendingItem.subtitle}
              </p>
            </>
          ) : (
            <p className="text-[12px] text-fg-secondary leading-5">
              Tidak ada aksi eksternal yang menunggu persetujuan saat ini.
            </p>
          )}
        </div>
      </div>

      <Link
        to="/creator/approvals"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-blue-cta transition-colors hover:bg-blue-700"
      >
        <span>Tinjau Approval Gate</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}
