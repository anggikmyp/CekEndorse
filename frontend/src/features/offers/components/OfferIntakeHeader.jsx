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
    <header className="mb-4 lg:mb-5 rounded-[24px] lg:rounded-[28px] border border-white/90 bg-bg-surface px-4 py-3.5 sm:px-5 lg:px-6 lg:py-4 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
          Tempel Tawaran Baru
        </h1>
        <span
          className={`shrink-0 rounded-full px-3 py-1 font-mono text-[12px] font-semibold tabular-nums ${
            isOverLimit
              ? "bg-red-100 text-status-destructive"
              : "bg-bg-bento-tint text-brand-primary"
          }`}
        >
          {formatCharCount(charCount)} / {formatCharCount(OFFER_RAW_TEXT_MAX_LENGTH)}
        </span>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Tempel Tawaran Endorse Baru
          </h1>
          <p className="mt-0.5 text-[13.5px] text-fg-muted">
            Salin pesan DM, WhatsApp, atau email hingga 4.000 karakter untuk
            ekstraksi &amp; cek indikasi risiko.
          </p>
        </div>

        <Link
          to="/creator/offers"
          className="inline-flex shrink-0 items-center justify-center rounded-full border border-border-default bg-bg-surface px-5 py-2.5 text-[13.5px] font-semibold text-fg-primary transition-colors hover:bg-bg-subtle"
        >
          Lihat Daftar Tawaran
        </Link>
      </div>
    </header>
  );
}
