import { Link } from "react-router-dom";
import { Bell, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Header for Offer List — aligned 1:1 with DashboardHeader:
 * - Desktop: Identical padding, title/subtitle sizes, search bar, "+ Tambah Tawaran", and circular Bell button.
 * - Mobile: "Daftar Tawaran (N)" + compact "+ Tambah" pill CTA.
 */
export function OfferListHeader({
  totalCount = 0,
  pendingApprovalsCount = 0,
  searchQuery,
  onSearchChange,
}) {
  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight tabular-nums">
          Daftar Tawaran ({totalCount})
        </h1>
        <Link
          to="/creator/offers/new"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-btn hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah</span>
        </Link>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Daftar Tawaran Endorse
          </h1>
          <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
            Atur semua tawaran yang masuk, lihat ringkasan, saring berdasarkan
            status, dan hapus tawaran yang tidak diperlukan.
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
              className="h-11 w-[260px] xl:w-[290px] rounded-full border border-border-default/70 bg-bg-subtle pl-10 pr-4 text-[14px] text-fg-primary placeholder:text-fg-muted outline-none transition-all focus:bg-bg-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
            />
          </label>

          <Link to="/creator/offers/new">
            <Button
              variant="primary"
              leftIcon={Plus}
              className="min-h-11 py-2 px-5 text-[14px]"
            >
              Tambah Tawaran
            </Button>
          </Link>

          <Link
            to="/creator/approvals"
            title="Notifikasi & Pengingat"
            aria-label="Notifikasi dan pengingat"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <Bell
              className="h-[19px] w-[19px]"
              strokeWidth={2}
              aria-hidden="true"
            />
            {pendingApprovalsCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-primary ring-2 ring-bg-surface"
              />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
