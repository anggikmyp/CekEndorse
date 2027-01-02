import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Plus, Search } from "lucide-react";
import { CreatorProfileMenu } from "@/components/layout/CreatorProfileMenu";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { getFirstName, getInitials } from "../utils/dashboardMetrics";

/**
 * Workspace Open Bento Header (Desktop) & Compact Greeting Top Bar (Mobile).
 */
export function DashboardHeader({
  displayName,
  pendingApprovalsCount = 0,
  searchQuery,
  onSearchChange,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const firstName = getFirstName(displayName);
  const initials = getInitials(displayName);

  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo className="h-10 w-10" />
          <div className="min-w-0">
            <h1 className="truncate text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Halo, {firstName}!
            </h1>
            <p className="truncate text-[12.5px] text-fg-secondary tabular-nums">
              {pendingApprovalsCount} approval tertahan aman
            </p>
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Buka menu akun"
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-bento-tint text-[13px] font-bold text-brand-primary shadow-btn hover:bg-blue-200/70 transition-colors cursor-pointer"
          >
            {initials}
          </button>
          <CreatorProfileMenu
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
          />
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Halo, {firstName}!
          </h1>
          <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
            Lihat tawaran endorse, perhatikan hal yang perlu diwaspadai, dan cek
            persetujuan hari ini.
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
