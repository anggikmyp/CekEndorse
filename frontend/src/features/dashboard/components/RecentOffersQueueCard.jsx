import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

const BAR_ACTIVE_COLOR = {
  blue: "bg-brand-primary",
  red: "bg-red-500",
  green: "bg-status-success",
};

function MiniCapsuleBars({ filled = 0, total = 7, color = "blue" }) {
  const activeClass = BAR_ACTIVE_COLOR[color] || BAR_ACTIVE_COLOR.blue;

  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`h-3.5 w-1.5 rounded-full ${
            idx < filled ? activeClass : "bg-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

/**
 * White Bento Card: Antrean Tawaran & Approval Terbaru (Desktop) / Antrean Terbaru (Mobile).
 */
export function RecentOffersQueueCard({ items = [], searchQuery = "" }) {
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <section
      aria-label="Antrean Tawaran dan Approval Terbaru"
      className="rounded-[24px] border border-border-default/80 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-[17px] lg:text-[19px] font-bold tracking-[-0.015em] text-fg-primary">
          <span className="lg:hidden">Antrean Terbaru</span>
          <span className="hidden lg:inline">
            Antrean Tawaran &amp; Approval Terbaru
          </span>
        </h2>

        <Link
          to="/creator/offers/new"
          className="hidden lg:inline-flex items-center gap-2 text-[13px] font-semibold text-fg-primary hover:text-brand-primary transition-colors"
        >
          <span>Tambah Baru</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-white shadow-blue-cta">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-bg-subtle px-4 py-8 text-center">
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
        <div className="space-y-3">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/creator/offers/${item.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl bg-bg-subtle px-3.5 py-3 lg:px-4 lg:py-3.5 transition-colors hover:bg-[#EAEFF6]"
            >
              {/* Left: Initials (desktop) + Title & Safe Subtitle */}
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <span className="hidden lg:flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-[12.5px] font-bold text-fg-secondary">
                  {item.initials}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
                    <span className="lg:hidden">{item.mobileTitle}</span>
                    <span className="hidden lg:inline">{item.title}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[12px] lg:text-[12.5px] text-fg-muted tabular-nums">
                    <span className="lg:hidden">{item.mobileSubtitle}</span>
                    <span className="hidden lg:inline">{item.subtitle}</span>
                  </p>
                </div>
              </div>

              {/* Middle (Desktop only): Aligned Stage / Risk Label + Capsule Progress Bars */}
              <div className="hidden xl:flex items-center gap-3 w-[176px] shrink-0">
                <span className="w-[74px] text-right text-[12px] font-medium text-fg-secondary tabular-nums shrink-0">
                  {item.progressLabel}
                </span>
                <MiniCapsuleBars
                  filled={item.progressFilled}
                  total={item.progressTotal}
                  color={item.progressColor}
                />
              </div>

              {/* Right: Aligned Stroke-Free Status Badge */}
              <div className="shrink-0 lg:w-[192px] lg:flex lg:justify-end">
                <span className="lg:hidden">
                  <StatusBadge
                    tone={item.statusTone}
                    label={item.mobileStatusLabel}
                  />
                </span>
                <span className="hidden lg:inline-flex w-full">
                  <StatusBadge
                    tone={item.statusTone}
                    label={item.statusLabel}
                    className="w-full justify-center"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
