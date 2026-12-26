import { Link } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Header for Offer List:
 * - Desktop: Open header (title, subtitle, pill search, "+ Tambah Tawaran") matching reference PNG.
 * - Mobile: "Daftar Tawaran (N)" + compact "+ Tambah" pill CTA.
 */
export function OfferListHeader({
  totalCount = 0,
  searchQuery,
  onSearchChange,
}) {
  return (
    <header className="mb-4 lg:mb-5">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-fg-primary leading-tight tabular-nums">
          Daftar Tawaran ({totalCount})
        </h1>
        <Link
          to="/creator/offers/new"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-blue-cta hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah</span>
        </Link>
      </div>

      {/* Desktop Open Header */}
      <div className="hidden lg:flex items-center justify-between gap-6 py-1">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Daftar Tawaran Endorse
          </h1>
          <p className="mt-1 text-[14px] text-fg-muted">
            Kelola seluruh tawaran masuk, ringkasan aman, filter status, dan
            hapus tawaran satuan.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-4 h-4 w-4 text-fg-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari brand atau tawaran..."
              aria-label="Cari brand atau tawaran"
              className="h-[44px] w-[250px] xl:w-[280px] rounded-full border border-border-default/70 bg-bg-surface pl-10 pr-4 text-[14px] text-fg-primary placeholder:text-fg-muted shadow-bento outline-none transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
            />
          </label>

          <Link to="/creator/offers/new">
            <Button
              variant="primary"
              leftIcon={Plus}
              className="min-h-[44px] py-2 px-5 text-[14px]"
            >
              Tambah Tawaran
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
