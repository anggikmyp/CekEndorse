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
    <header className="mb-4 lg:mb-5">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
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

      {/* Desktop Open Header (sits cleanly on canvas like reference) */}
      <div className="hidden lg:flex items-center justify-between gap-6 py-1">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            Tempel Tawaran Endorse Baru
          </h1>
          <p className="mt-1 text-[14px] text-fg-muted">
            Salin pesan DM, WhatsApp, atau email hingga 4.000 karakter untuk
            ekstraksi &amp; cek indikasi risiko.
          </p>
        </div>

        <Link
          to="/creator/offers"
          className="inline-flex shrink-0 items-center justify-center rounded-full border border-border-default bg-bg-surface px-5 py-2.5 text-[13.5px] font-semibold text-fg-primary shadow-bento transition-colors hover:bg-bg-subtle"
        >
          Lihat Daftar Tawaran
        </Link>
      </div>
    </header>
  );
}
