import { Link } from "react-router-dom";
import { Bell, CalendarClock, Plus } from "lucide-react";

/**
 * Consistent Header for Jadwal Tayang — aligned 1:1 with all Creator pages.
 */
export function ScheduleHeader({ onOpenAddSlot, conflictCount = 0 }) {
  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <div>
          <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Jadwal Tayang
          </h1>
          <span className="text-[11.5px] font-medium text-fg-muted">
            Waktu Indonesia Barat (WIB)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/creator/schedule/reminders"
            className="inline-flex items-center gap-1 rounded-full border border-brand-primary bg-white px-3 py-2 text-[12px] font-semibold text-brand-primary shadow-btn transition-colors hover:bg-brand-primary/8"
          >
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pengingat</span>
          </Link>

          <button
            type="button"
            onClick={onOpenAddSlot}
            className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn transition-colors hover:bg-brand-primary/90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah</span>
          </button>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Jadwal Tayang
          </h1>
          <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
            Pantau seluruh jadwal konten Anda dalam Waktu Indonesia Barat (WIB)
            dan cek tanggal yang bentrok secara otomatis.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/creator/schedule/reminders"
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-brand-primary bg-white px-4 text-[13px] font-semibold text-brand-primary shadow-btn transition-colors duration-200 hover:bg-brand-primary/8"
          >
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            <span>Pengingat</span>
          </Link>

          <button
            type="button"
            onClick={onOpenAddSlot}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-brand-primary px-4 text-[13px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </button>

          <Link
            to="/creator/approvals"
            title="Daftar Persetujuan"
            aria-label="Daftar Persetujuan"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <Bell
              className="h-[19px] w-[19px]"
              strokeWidth={2}
              aria-hidden="true"
            />
            {conflictCount > 0 && (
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
