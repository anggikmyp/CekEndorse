import { ArrowUpDown } from "lucide-react";

/**
 * Filter Pill Tabs & Sort Toggle:
 * - Desktop: Inside White Bento List Card header with right-aligned WIB sort toggle.
 * - Mobile: Standalone horizontal filter pill strip above the list card.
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
      label: `Indikasi Risiko (${counts.risk})`,
      mobileLabel: `Risiko (${counts.risk})`,
    },
    {
      id: "approval",
      label: `Menunggu Approval (${counts.approval})`,
      mobileLabel: `Approval (${counts.approval})`,
    },
    {
      id: "deal",
      label: `Deal & Selesai (${counts.deal})`,
      mobileLabel: `Deal (${counts.deal})`,
    },
  ];

  if (variant === "mobile") {
    return (
      <div
        role="tablist"
        aria-label="Filter status tawaran"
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
              className={`shrink-0 rounded-full px-4 py-2 text-[12.5px] font-semibold shadow-btn transition-all cursor-pointer tabular-nums ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "bg-bg-surface text-fg-secondary hover:text-fg-primary"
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
    <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 mb-5">
      <div
        role="tablist"
        aria-label="Filter status tawaran"
        className="flex flex-wrap items-center gap-2"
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
              className={`rounded-full px-4 py-2 text-[13px] font-semibold shadow-btn transition-all cursor-pointer tabular-nums ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "bg-bg-surface text-fg-secondary hover:bg-bg-subtle hover:text-fg-primary"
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
        className="inline-flex items-center gap-1.5 rounded-full bg-bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-fg-secondary shadow-btn hover:text-fg-primary transition-colors cursor-pointer"
      >
        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          Diurutkan:{" "}
          {sortOrder === "desc" ? "Terbaru masuk (WIB)" : "Terlama masuk (WIB)"}
        </span>
      </button>
    </div>
  );
}
