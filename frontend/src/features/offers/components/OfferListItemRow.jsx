import { Link } from "react-router-dom";
import { Loader2, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

/**
 * Single Offer Row in Daftar Tawaran Endorse:
 * - Desktop: Aligned columns (avatar + title/summary | stroke-free badge | Tinjau Detail / Analisis Sekarang | Trash2).
 * - Mobile: Compact 2-line Bento card row with stroke-free badge.
 */
export function OfferListItemRow({
  item,
  isAnalyzing = false,
  onAnalyze,
  onRequestDelete,
}) {
  return (
    <div className="rounded-2xl bg-bg-subtle px-4 py-3.5 transition-colors hover:bg-[#EAEFF6]">
      {/* Mobile Compact Row */}
      <div className="lg:hidden">
        <div className="flex items-start justify-between gap-2.5">
          <Link
            to={`/creator/offers/${item.id}`}
            className="min-w-0 flex-1 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[14.5px] font-bold text-fg-primary">
                {item.mobileTitle}
              </p>
              <StatusBadge
                tone={item.statusTone}
                label={item.mobileStatusLabel}
                className="shrink-0"
              />
            </div>
            <p className="truncate text-[12.5px] text-fg-muted tabular-nums">
              {item.mobileSummary}
            </p>
          </Link>

          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            aria-label={`Hapus tawaran ${item.brandName}`}
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-surface text-fg-muted hover:bg-red-50 hover:text-status-destructive transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Aligned Row */}
      <div className="hidden lg:flex items-center justify-between gap-4">
        <Link
          to={`/creator/offers/${item.id}`}
          className="group flex items-center gap-3.5 min-w-0 flex-1"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-[12.5px] font-bold text-fg-secondary">
            {item.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14.5px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
              {item.title}
            </p>
            <p className="mt-0.5 truncate text-[12.5px] text-fg-muted tabular-nums">
              {item.summary}
            </p>
          </div>
        </Link>

        {/* Right Aligned Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-[172px] flex justify-end">
            <StatusBadge
              tone={item.statusTone}
              label={item.statusLabel}
              className="w-full justify-center"
            />
          </div>

          <div className="w-[148px]">
            {item.isAnalyzed ? (
              <Link
                to={`/creator/offers/${item.id}`}
                className="inline-flex w-full items-center justify-center rounded-full border border-border-default bg-bg-surface px-4 py-2 text-[12.5px] font-semibold text-fg-primary shadow-btn transition-colors hover:bg-slate-50 hover:border-slate-300"
              >
                Tinjau Detail
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onAnalyze(item.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-blue-cta transition-colors hover:bg-blue-700 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <span>Analisis Sekarang</span>
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            title={`Hapus ${item.brandName}`}
            aria-label={`Hapus tawaran ${item.brandName}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-default/70 bg-bg-surface text-fg-muted shadow-btn transition-colors hover:border-red-200 hover:bg-red-50 hover:text-status-destructive cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
