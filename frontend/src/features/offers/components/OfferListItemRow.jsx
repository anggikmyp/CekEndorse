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

function getFriendlyStatusLabel(label) {
  const map = {
    "Risiko Tinggi": "Perlu Diwaspadai",
    "Menunggu Approval": "Perlu Persetujuan",
    "Pending Gate": "Persetujuan",
    "Deal Disepakati": "Sepakat",
    "Belum Dianalisis": "Belum Diperiksa",
  };
  return map[label] || label;
}

function getFriendlySummary(summary) {
  if (!summary) return "";
  return String(summary)
    .replace(/\(indikasi risiko\)/gi, "(perlu diwaspadai)")
    .replace(/menunggu approval/gi, "menunggu persetujuan")
    .replace(/Belum dianalisis/gi, "Belum diperiksa")
    .replace(/tautan publik kreator/gi, "tautan terima tawaran");
}

/**
 * Single Offer Row in Daftar Tawaran Endorse — clean aligned 3-column table row.
 */
export function OfferListItemRow({
  item,
  isAnalyzing = false,
  onAnalyze,
  onRequestDelete,
}) {
  const avatarTone =
    AVATAR_TONE_CLASSES[item.statusTone] || AVATAR_TONE_CLASSES.info;
  const statusLabel = getFriendlyStatusLabel(item.statusLabel);
  const mobileStatusLabel = getFriendlyStatusLabel(item.mobileStatusLabel);
  const summaryText = getFriendlySummary(item.summary);
  const mobileSummaryText = getFriendlySummary(item.mobileSummary);

  return (
    <div className="py-4 px-2 lg:px-3 transition-colors hover:bg-brand-primary/4">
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
                label={mobileStatusLabel}
                className="shrink-0"
              />
            </div>
            <p className="truncate text-[12.5px] text-fg-secondary tabular-nums">
              {mobileSummaryText}
            </p>
          </Link>

          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            aria-label={`Hapus tawaran ${item.brandName}`}
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-fg-muted shadow-btn transition-colors hover:bg-red-50 hover:text-status-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Aligned 3-Column Table Row */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_184px_204px] items-center gap-4">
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
            <p className="truncate text-[14px] font-bold text-fg-primary transition-colors group-hover:text-brand-primary">
              {item.title}
            </p>
            <p className="mt-0.5 truncate text-[12.5px] text-fg-secondary tabular-nums">
              {summaryText}
            </p>
          </div>
        </Link>

        {/* Col 2: Uniform-Width Centered Status Badge */}
        <div className="flex justify-center">
          <StatusBadge
            tone={item.statusTone}
            label={statusLabel}
            className="w-full justify-center"
          />
        </div>

        {/* Col 3: Action Pill + Delete Icon Button */}
        <div className="flex items-center justify-end gap-2.5">
          <div className="flex-1 min-w-0">
            {item.isAnalyzed ? (
              <Link
                to={`/creator/offers/${item.id}`}
                className="inline-flex h-9 w-full items-center justify-center rounded-full bg-brand-primary px-4 text-[12.5px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90"
              >
                Lihat Detail
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onAnalyze(item.id)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-brand-primary px-4 text-[12.5px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Memeriksa...</span>
                  </>
                ) : (
                  <span>Periksa Sekarang</span>
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            title={`Hapus ${item.brandName}`}
            aria-label={`Hapus tawaran ${item.brandName}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-fg-muted shadow-btn transition-colors hover:bg-red-50 hover:text-status-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
