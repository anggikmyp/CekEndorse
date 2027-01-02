import { Link } from "react-router-dom";
import { Bell } from "lucide-react";

/**
 * Header for Kalkulator Harga & Rate Card — aligned with Dashboard & Offer List:
 * - Desktop: Title + subtitle on left | Mode toggle pill ("Pakai Rate Card Saya" / "Tanpa Rate Card (Estimasi)") + circular Bell on right.
 * - Mobile: Compact title + compact mode toggle.
 */
export function PricingHeader({ useSavedRateCard, onToggleMode }) {
  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <h1 className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
          Kalkulator Harga
        </h1>
        <button
          type="button"
          onClick={() => onToggleMode(!useSavedRateCard)}
          className="rounded-full bg-brand-primary/8 px-3 py-1.5 text-[11.5px] font-semibold text-brand-primary shadow-btn cursor-pointer"
        >
          {useSavedRateCard ? "Rate Card Saya" : "Mode Estimasi"}
        </button>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Kalkulator Harga &amp; Rate Card
          </h1>
          <p className="mt-0.5 text-[13.5px] text-fg-muted">
            Hitung rekomendasi harga per komponen (tetap dapat digunakan tanpa
            mengisi rate card pribadi).
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Mode Toggle Segmented Pill */}
          <div
            role="group"
            aria-label="Mode sumber tarif"
            className="inline-flex items-center rounded-full bg-brand-primary/6 p-1 shadow-btn"
          >
            <button
              type="button"
              onClick={() => onToggleMode(true)}
              aria-pressed={useSavedRateCard}
              className={`rounded-full px-4 py-2 text-[12.5px] font-semibold transition-all cursor-pointer ${
                useSavedRateCard
                  ? "bg-brand-primary text-white shadow-btn"
                  : "text-fg-secondary hover:text-fg-primary"
              }`}
            >
              Pakai Rate Card Saya
            </button>
            <button
              type="button"
              onClick={() => onToggleMode(false)}
              aria-pressed={!useSavedRateCard}
              className={`rounded-full px-4 py-2 text-[12.5px] font-semibold transition-all cursor-pointer ${
                !useSavedRateCard
                  ? "bg-brand-primary text-white shadow-btn"
                  : "text-fg-secondary hover:text-fg-primary"
              }`}
            >
              Tanpa Rate Card (Estimasi)
            </button>
          </div>

          <Link
            to="/creator/approvals"
            title="Notifikasi & Pengingat"
            aria-label="Notifikasi dan pengingat"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
