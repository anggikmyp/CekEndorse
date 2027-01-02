import { ArrowUpDown } from "lucide-react";

/**
 * Filter Pill Tabs & Sort Toggle — aligned with Riwayat Bantuan & Daftar Kerja Sama.
 */
export function OfferListFilterBar({
  activeFilter,
  onFilterChange,
  counts,
  sortOrder,
  onToggleSort,
  variant = "desktop",
}) {
  const tabs = [
    {
      id: "all",
      label: `Semua (${counts.all})`,
      mobileLabel: "Semua",
    },
    {
      id: "risk",
      label: `Perlu Diwaspadai (${counts.risk})`,
      mobileLabel: `Waspada (${counts.risk})`,
    },
    {
      id: "approval",
      label: `Perlu Persetujuan (${counts.approval})`,
      mobileLabel: `Persetujuan (${counts.approval})`,
    },
    {
      id: "deal",
      label: `Sepakat & Selesai (${counts.deal})`,
      mobileLabel: `Sepakat (${counts.deal})`,
    },
  ];

  if (variant === "mobile") {
    return (
      <div
        role="tablist"
        aria-label="Saring status tawaran"
        className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFilterChange(tab.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 tabular-nums ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "bg-white text-fg-secondary hover:text-brand-primary"
              }`}
            >
              {tab.mobileLabel}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 border-b border-border-default/60 pb-4">
      <div
        role="tablist"
        aria-label="Saring status tawaran"
        className="flex flex-wrap items-center gap-1.5"
      >
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFilterChange(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 tabular-nums ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "bg-white text-fg-secondary hover:text-brand-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleSort}
        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-fg-secondary shadow-btn transition-colors hover:text-brand-primary"
      >
        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          Urutkan: {sortOrder === "desc" ? "Terbaru" : "Terlama"}
        </span>
      </button>
    </div>
  );
}
