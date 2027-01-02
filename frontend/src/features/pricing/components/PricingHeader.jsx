import { Link } from "react-router-dom";
import { Bell } from "lucide-react";

/**
 * Consistent Header for Kalkulator Harga — aligned 1:1 with all Creator pages.
 */
export function PricingHeader({ useSavedRateCard, onToggleMode }) {
  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
          Kalkulator Harga
        </h1>
        <button
          type="button"
          onClick={() => onToggleMode(!useSavedRateCard)}
          className="rounded-full bg-brand-primary/10 px-3 py-1.5 text-[11.5px] font-semibold text-brand-primary shadow-btn"
        >
          {useSavedRateCard ? "Daftar Harga Saya" : "Perkiraan Otomatis"}
        </button>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Kalkulator Harga
          </h1>
          <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
            Hitung perkiraan harga yang adil berdasarkan jenis konten dan syarat
            kerja sama. Bisa dipakai tanpa menyimpan daftar harga.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Mode Toggle Segmented Pill */}
          <div
            role="group"
            aria-label="Pilih cara menghitung harga"
            className="inline-flex h-11 items-center rounded-full bg-brand-primary/6 p-1 shadow-btn"
          >
            <button
              type="button"
              onClick={() => onToggleMode(true)}
              aria-pressed={useSavedRateCard}
              className={`h-9 rounded-full px-4 text-[12.5px] font-semibold transition-colors duration-200 ${
                useSavedRateCard
                  ? "bg-brand-primary text-white shadow-btn"
                  : "text-fg-secondary hover:text-fg-primary"
              }`}
            >
              Pakai Daftar Harga
            </button>
            <button
              type="button"
              onClick={() => onToggleMode(false)}
              aria-pressed={!useSavedRateCard}
              className={`h-9 rounded-full px-4 text-[12.5px] font-semibold transition-colors duration-200 ${
                !useSavedRateCard
                  ? "bg-brand-primary text-white shadow-btn"
                  : "text-fg-secondary hover:text-fg-primary"
              }`}
            >
              Perkiraan Otomatis
            </button>
          </div>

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
          </Link>
        </div>
      </div>
    </header>
  );
}
