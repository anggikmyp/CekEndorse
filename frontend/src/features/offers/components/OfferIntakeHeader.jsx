import { Link } from "react-router-dom";
import { OFFER_RAW_TEXT_MAX_LENGTH } from "../constants/offerPlatforms";
import { formatCharCount } from "../utils/offerValidation";

/**
 * Header for Offer Intake:
 * - Desktop: White Bento Header Card with title, subtitle, and "Lihat Daftar Tawaran" pill button.
 * - Mobile: Compact title + live character counter pill (1.240 / 4.000).
 */
export function OfferIntakeHeader({ charCount = 0 }) {
  const isOverLimit = charCount > OFFER_RAW_TEXT_MAX_LENGTH;

  return (
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
          Tambah Tawaran Baru
        </h1>
        <span
          className={`shrink-0 font-mono text-[12px] font-semibold tabular-nums ${
            isOverLimit ? "text-status-destructive" : "text-fg-muted"
          }`}
        >
          {formatCharCount(charCount)} / {formatCharCount(OFFER_RAW_TEXT_MAX_LENGTH)}
        </span>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Tambah Tawaran Baru
          </h1>
          <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
            Salin pesan dari DM, WhatsApp, atau email untuk mendapatkan
            ringkasan tawaran dan mengetahui hal-hal yang perlu diperhatikan.
          </p>
        </div>

        <Link
          to="/creator/offers"
          className="inline-flex shrink-0 items-center justify-center rounded-full border border-brand-primary bg-white px-5 py-2.5 text-[13px] font-semibold text-brand-primary shadow-btn transition-colors duration-200 hover:bg-brand-primary/8"
        >
          Lihat Daftar Tawaran
        </Link>
      </div>
    </header>
  );
}
