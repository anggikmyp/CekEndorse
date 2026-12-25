import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, ShieldCheck } from "lucide-react";
import { CreatorProfileMenu } from "@/components/layout/CreatorProfileMenu";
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
    <header className="mb-4 lg:mb-5 rounded-[24px] lg:rounded-[28px] border border-white/90 bg-bg-surface px-4 py-3.5 sm:px-5 lg:px-6 lg:py-4 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-brand-primary text-white shadow-blue-cta">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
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
            className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-bento-tint text-[13px] font-bold text-brand-primary hover:bg-blue-200/70 transition-colors cursor-pointer"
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
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Halo, {firstName}!
          </h1>
          <p className="mt-0.5 text-[13.5px] text-fg-muted">
            Pantau tawaran endorse, indikasi risiko, dan persetujuan hari ini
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
              className="h-[44px] w-[260px] xl:w-[290px] rounded-full border border-border-default/70 bg-bg-subtle pl-10 pr-4 text-[14px] text-fg-primary placeholder:text-fg-muted outline-none transition-all focus:bg-bg-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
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
