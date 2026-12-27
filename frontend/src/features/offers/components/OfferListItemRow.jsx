import { Link } from "react-router-dom";
import { Loader2, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

const AVATAR_TONE_CLASSES = {
  warning: "bg-amber-100/90 text-amber-800",
  destructive: "bg-red-100/90 text-red-700",
  success: "bg-emerald-100/90 text-emerald-700",
  info: "bg-blue-100/90 text-brand-primary",
  neutral: "bg-slate-100 text-fg-secondary",
};

/**
 * Single Offer Row in Daftar Tawaran Endorse — styled identically to Dashboard Queue:
 * - Clean unboxed row directly on white surface with subtle divider & soft blue hover tint
 * - Pastel status-coded circular avatar, full-width stroke-free StatusBadge, and shadow-btn actions
 */
export function OfferListItemRow({
  item,
  isAnalyzing = false,
  onAnalyze,
  onRequestDelete,
}) {
  const avatarTone =
    AVATAR_TONE_CLASSES[item.statusTone] || AVATAR_TONE_CLASSES.info;

  return (
    <div className="py-3.5 px-2 lg:px-4 rounded-xl transition-colors hover:bg-brand-primary/3">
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
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-surface text-fg-muted shadow-btn hover:bg-red-50 hover:text-status-destructive transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Aligned Table Row */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_188px_198px] items-center gap-4">
        {/* Col 1: Pastel Circle Avatar + Brand/Offer Title & Summary */}
        <Link
          to={`/creator/offers/${item.id}`}
          className="group flex items-center gap-3.5 min-w-0"
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold ${avatarTone}`}
          >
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

        {/* Col 2: Full-width Stroke-Free Pastel Status Badge */}
        <div className="w-full flex justify-center">
          <StatusBadge
            tone={item.statusTone}
            label={item.statusLabel}
            className="w-full justify-center"
          />
        </div>

        {/* Col 3: Action Pill + Delete Icon Button */}
        <div className="flex items-center justify-end gap-2.5">
          <div className="flex-1 min-w-0">
            {item.isAnalyzed ? (
              <Link
                to={`/creator/offers/${item.id}`}
                className="inline-flex w-full items-center justify-center rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-btn transition-colors hover:bg-blue-700"
              >
                Tinjau Detail
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onAnalyze(item.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-btn transition-colors hover:bg-blue-700 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-fg-muted shadow-btn transition-colors hover:bg-red-50 hover:text-status-destructive cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
