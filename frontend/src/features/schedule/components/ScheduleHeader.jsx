import { Link } from "react-router-dom";
import { Bell, CalendarClock, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Header for Jadwal Tayang & Cek Bentrok Tenggat — aligned with Dashboard & Offer List:
 * - Desktop: Title + WIB subtitle on left | "+ Tambah Slot Jadwal" button + circular Bell on right.
 * - Mobile: "Jadwal & Bentrok" on left | "WIB (UTC+7)" on right.
 */
export function ScheduleHeader({ onOpenAddSlot, conflictCount = 0 }) {
  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <div>
          <h1 className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Jadwal &amp; Bentrok
          </h1>
          <span className="text-[11.5px] font-semibold text-fg-muted tabular-nums">
            WIB (UTC+7)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/creator/schedule/reminders"
            className="inline-flex items-center gap-1 rounded-full bg-brand-primary/8 px-3 py-2 text-[12px] font-semibold text-brand-primary shadow-btn hover:bg-brand-primary/14 transition-colors"
          >
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pengingat</span>
          </Link>

          <button
            type="button"
            onClick={onOpenAddSlot}
            className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Slot</span>
          </button>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Jadwal Tayang &amp; Cek Bentrok Tenggat
          </h1>
          <p className="mt-0.5 text-[13.5px] text-fg-muted">
            Zona waktu konsisten: WIB (Asia/Jakarta, UTC+7). Deteksi otomatis
            bentrok tanggal &amp; alternatif slot dari backend.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link to="/creator/schedule/reminders">
            <Button
              variant="strokePrimary"
              leftIcon={CalendarClock}
              className="min-h-11 py-2 px-5 text-[14px]"
            >
              Pengingat (Reminders)
            </Button>
          </Link>

          <Button
            type="button"
            variant="primary"
            leftIcon={Plus}
            onClick={onOpenAddSlot}
            className="min-h-11 py-2 px-5 text-[14px]"
          >
            Tambah Slot Jadwal
          </Button>

          <Link
            to="/creator/approvals"
            title="Notifikasi & Pengingat"
            aria-label="Notifikasi dan pengingat"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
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
