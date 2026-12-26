import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import {
  OFFER_RAW_TEXT_MAX_LENGTH,
  OFFER_SOURCE_PLATFORMS,
} from "../constants/offerPlatforms";
import { formatCharCount } from "../utils/offerValidation";

/**
 * Main Offer Intake Form Card (Desktop & Mobile):
 * - Live 4.000 character counter (Consolas, tabular-nums)
 * - Soft-filled textarea (non-auto-open URLs)
 * - Optional Sumber Platform pill selector
 * - Safety notice box
 * - "Simpan Saja (Tanpa Analisis)" & "Simpan & Analisis Sekarang" actions
 */
export function OfferTextareaCard({
  rawText,
  onRawTextChange,
  sourcePlatform,
  onSourcePlatformChange,
  error,
  formAlert,
  submittingMode,
  onSaveOnly,
  onSaveAndAnalyze,
}) {
  const charCount = rawText.length;
  const isOverLimit = charCount > OFFER_RAW_TEXT_MAX_LENGTH;
  const isSubmitting = Boolean(submittingMode);

  function handlePlatformClick(platform) {
    if (isSubmitting) return;
    onSourcePlatformChange(sourcePlatform === platform ? "" : platform);
  }

  return (
    <div className="flex-1 flex flex-col space-y-4 lg:space-y-0">
      <section
        aria-label="Form Isi Pesan Tawaran"
        className="flex-1 rounded-[24px] border border-white/85 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento flex flex-col justify-between"
      >
        <div className="flex-1 flex flex-col space-y-4">
          {/* Desktop Textarea Label & Live Counter Pill */}
          <div className="hidden lg:flex items-center justify-between gap-3">
            <label
              htmlFor="offer-raw-text"
              className="text-[15px] font-bold text-fg-primary"
            >
              Isi Pesan Tawaran (Maks. 4.000 Karakter)
            </label>
            <span
              className={`rounded-full px-3 py-1 font-mono text-[12px] font-semibold tabular-nums ${
                isOverLimit
                  ? "bg-red-100 text-status-destructive"
                  : "bg-bg-bento-tint text-brand-primary"
              }`}
            >
              {formatCharCount(charCount)} /{" "}
              {formatCharCount(OFFER_RAW_TEXT_MAX_LENGTH)} karakter
            </span>
          </div>

          {formAlert && (
            <InlineAlert
              tone={formAlert.tone}
              title={formAlert.title}
              message={formAlert.message}
            />
          )}

          {/* Soft-Filled Textarea (stretches to fill vertical space on desktop) */}
          <div className="flex-1 flex flex-col space-y-1.5">
            <textarea
              id="offer-raw-text"
              name="rawText"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              disabled={isSubmitting}
              placeholder="Tempel pesan DM, WhatsApp, atau email tawaran endorse di sini (maks. 4.000 karakter)..."
              aria-label="Isi pesan tawaran endorse"
              aria-invalid={Boolean(error || isOverLimit)}
              className={`w-full flex-1 min-h-[210px] lg:min-h-[300px] resize-none lg:resize-y rounded-2xl p-3.5 lg:p-4 text-[14.5px] leading-relaxed text-fg-primary placeholder:text-slate-400 outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                error || isOverLimit
                  ? "bg-red-50/85 ring-1 ring-red-300"
                  : "bg-transparent lg:bg-bg-subtle focus:bg-bg-surface focus:ring-2 focus:ring-brand-primary/20"
              }`}
            />
            {error && (
              <p className="px-1 text-[12.5px] font-medium text-status-destructive">
                {error}
              </p>
            )}
          </div>

          {/* Optional Source Platform Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[12.5px] lg:text-[13px] font-semibold text-fg-primary mr-1">
              Sumber Platform (Opsional):
            </span>
            {OFFER_SOURCE_PLATFORMS.map((platform) => {
              const isSelected = sourcePlatform === platform;
              return (
                <button
                  key={platform}
                  type="button"
                  disabled={isSubmitting}
                  aria-pressed={isSelected}
                  onClick={() => handlePlatformClick(platform)}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    isSelected
                      ? "bg-brand-primary text-white shadow-blue-cta"
                      : "bg-bg-subtle text-fg-secondary hover:bg-slate-200/70 hover:text-fg-primary"
                  }`}
                >
                  {platform}
                </button>
              );
            })}
          </div>

          {/* Desktop Safety Banner (inside card) */}
          <div className="hidden lg:flex items-center gap-3.5 rounded-2xl border border-border-default bg-bg-surface px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-bento-tint text-brand-primary">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13px] font-bold text-fg-primary">
                Perlindungan URL &amp; Prompt Injection Aktif
              </p>
              <p className="text-[12.5px] text-fg-muted">
                URL di dalam teks tawaran diperlakukan sebagai teks biasa dan
                tidak pernah dibuka otomatis oleh sistem.
              </p>
            </div>
          </div>
        </div>

        {/* Desktop Action Row */}
        <div className="hidden lg:flex items-center justify-end gap-3 pt-6">
          <Button
            type="button"
            variant="strokePrimary"
            isLoading={submittingMode === "saveOnly"}
            loadingText="Menyimpan..."
            disabled={isSubmitting}
            onClick={onSaveOnly}
          >
            Simpan Saja (Tanpa Analisis)
          </Button>

          <Button
            type="button"
            variant="primary"
            isLoading={submittingMode === "analyze"}
            loadingText="Menyimpan & Menganalisis..."
            disabled={isSubmitting}
            rightIcon={ArrowRight}
            onClick={onSaveAndAnalyze}
          >
            Simpan &amp; Analisis Sekarang
          </Button>
        </div>
      </section>

      {/* Mobile Safety Notice Card (separate card per mobile PDF reference) */}
      <div className="lg:hidden rounded-[24px] border border-blue-200/80 bg-white/85 px-5 py-4 shadow-bento">
        <p className="text-[14.5px] font-bold text-fg-primary">
          URL tidak dibuka otomatis
        </p>
        <p className="mt-1 text-[13px] text-fg-secondary leading-5">
          Tautan dalam pesan ditampilkan sebagai teks biasa agar aman dari
          phishing.
        </p>
      </div>

      {/* Mobile Action Buttons */}
      <div className="lg:hidden space-y-3 pt-1">
        <Button
          type="button"
          variant="primary"
          fullWidth
          isLoading={submittingMode === "analyze"}
          loadingText="Menyimpan & Menganalisis..."
          disabled={isSubmitting}
          onClick={onSaveAndAnalyze}
        >
          Simpan &amp; Analisis Sekarang
        </Button>

        <Button
          type="button"
          variant="strokePrimary"
          fullWidth
          isLoading={submittingMode === "saveOnly"}
          loadingText="Menyimpan..."
          disabled={isSubmitting}
          onClick={onSaveOnly}
        >
          Simpan Saja (Tanpa Analisis)
        </Button>
      </div>
    </div>
  );
}
