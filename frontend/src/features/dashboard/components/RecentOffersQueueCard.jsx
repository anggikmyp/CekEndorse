import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

const AVATAR_TONE_CLASSES = {
  warning: "bg-amber-100/90 text-amber-800",
  destructive: "bg-red-100/90 text-red-700",
  success: "bg-emerald-100/90 text-emerald-700",
  info: "bg-blue-100/90 text-brand-primary",
  neutral: "bg-slate-100 text-fg-secondary",
};

function StageMeta({ item }) {
  const tone = item.statusTone || "info";
  const label = (item.progressLabel || "Tahap 1/5").replace(":", "");

  let Icon = Layers;
  let iconClass = "text-brand-primary";

  if (tone === "destructive") {
    Icon = AlertTriangle;
    iconClass = "text-status-destructive";
  } else if (tone === "success") {
    Icon = CheckCircle2;
    iconClass = "text-status-success";
  } else if (tone === "warning") {
    Icon = Clock;
    iconClass = "text-amber-600";
  }

  return (
    <span className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-primary/6 px-3 py-1 text-[12px] font-semibold text-fg-secondary tabular-nums whitespace-nowrap">
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${iconClass}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

/**
 * White Bento Card: Antrean Tawaran & Approval Terbaru
 * Table-row layout inspired by clean Current Tasks reference:
 * - Soft blue-tinted header strip (Brand / Tawaran · Tahap · Status · Aksi)
 * - Clean unboxed rows with pastel circular initials, icon+text stage (no bar indicators),
 *   stroke-free status badge, and quick action trigger.
 */
export function RecentOffersQueueCard({ items = [], searchQuery = "" }) {
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <section
      aria-label="Antrean Tawaran dan Approval Terbaru"
      className="rounded-3xl bg-bg-surface p-4 sm:p-5 shadow-bento flex flex-col h-full min-h-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3.5 shrink-0">
        <h2 className="text-[17px] lg:text-[19px] font-bold tracking-[-0.015em] text-fg-primary">
          <span className="lg:hidden">Antrean Terbaru</span>
          <span className="hidden lg:inline">
            Antrean Tawaran &amp; Approval Terbaru
          </span>
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-2xl bg-brand-primary/4 px-4 py-8 text-center">
          <p className="text-[14px] font-semibold text-fg-primary">
            {hasSearch
              ? `Tidak ada tawaran yang cocok dengan "${searchQuery}"`
              : "Belum ada antrean tawaran"}
          </p>
          <p className="mt-1 text-[12.5px] text-fg-muted">
            {hasSearch
              ? "Coba kata kunci brand atau status lain."
              : "Tambahkan tawaran pertama untuk memulai analisis."}
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Desktop Soft Column Header Strip */}
          <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_132px_188px_48px] items-center gap-3 rounded-xl bg-brand-primary/6 px-4 py-2 text-[11.5px] font-semibold text-fg-muted mb-1 shrink-0">
            <span>Brand &amp; Tawaran</span>
            <span className="text-center">Tahap</span>
            <span className="text-center">Status</span>
            <span className="text-right">Aksi</span>
          </div>

          {/* Scrollable Rows */}
          <div className="flex-1 min-h-0 divide-y divide-slate-100 lg:overflow-y-auto lg:pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-brand-primary/20 [&::-webkit-scrollbar-track]:bg-transparent [scrollbar-width:thin] [scrollbar-color:rgba(37,99,235,0.2)_transparent]">
            {items.map((item) => {
              const avatarTone =
                AVATAR_TONE_CLASSES[item.statusTone] ||
                AVATAR_TONE_CLASSES.info;

              return (
                <Link
                  key={item.id}
                  to={`/creator/offers/${item.id}`}
                  className="group flex items-center justify-between gap-3 py-3 px-2 lg:px-4 lg:grid lg:grid-cols-[minmax(0,1fr)_132px_188px_48px] transition-colors hover:bg-brand-primary/3 rounded-xl"
                >
                  {/* Col 1: Pastel Circle Avatar + Brand/Offer Title & Subtitle */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <span
                      className={`hidden lg:flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold ${avatarTone}`}
                    >
                      {item.initials}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
                        <span className="lg:hidden">{item.mobileTitle}</span>
                        <span className="hidden lg:inline">{item.title}</span>
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-fg-muted tabular-nums">
                        <span className="lg:hidden">{item.mobileSubtitle}</span>
                        <span className="hidden lg:inline">
                          {item.subtitle}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Col 2 (Desktop): Full-width Stage Pill */}
                  <div className="hidden lg:flex w-full items-center">
                    <StageMeta item={item} />
                  </div>

                  {/* Col 3: Full-width Stroke-Free Pastel Status Pill */}
                  <div className="shrink-0 lg:w-full lg:flex lg:justify-center">
                    <span className="lg:hidden">
                      <StatusBadge
                        tone={item.statusTone}
                        label={item.mobileStatusLabel}
                      />
                    </span>
                    <span className="hidden lg:flex w-full">
                      <StatusBadge
                        tone={item.statusTone}
                        label={item.statusLabel}
                        className="w-full justify-center"
                      />
                    </span>
                  </div>

                  {/* Col 4 (Desktop): Action Trigger Icon */}
                  <div className="hidden lg:flex justify-end">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-fg-muted transition-colors group-hover:bg-brand-primary/10 group-hover:text-brand-primary"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
