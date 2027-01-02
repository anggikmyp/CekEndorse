import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import {
  OFFER_RAW_TEXT_MAX_LENGTH,
  OFFER_SOURCE_PLATFORMS,
} from "../constants/offerPlatforms";
import { formatCharCount } from "../utils/offerValidation";

/**
 * Clean, aligned Offer Intake Form Card (Desktop & Mobile):
 * - Zero triple-nested shadowed boxes
 * - Soft blue-tinted textarea matching CekEndorse design tokens
 * - Optional Asal Pesan pill selector
 * - Calm hairlined safety note ("Perlindungan Pesan & Tautan")
 * - "Analisis Saja" & "Simpan & Analisis" actions
 */
export function OfferTextareaCard({
  rawText,
  onRawTextChange,
  sourcePlatform,
  onSourcePlatformChange,
  error,
  formAlert,
  submittingMode,
  onAnalyzeOnly,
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
        className="flex-1 rounded-3xl bg-white p-5 lg:p-6 shadow-bento flex flex-col justify-between gap-5"
      >
        <div className="flex-1 flex flex-col gap-4">
          {/* Desktop Textarea Label & Subtle Live Counter */}
          <div className="hidden lg:flex items-baseline justify-between gap-3">
            <label
              htmlFor="offer-raw-text"
              className="text-[15px] font-bold tracking-[-0.01em] text-fg-primary"
            >
              Pesan Tawaran dari Brand
            </label>
            <span
              className={`text-[12px] font-medium tabular-nums ${
                isOverLimit ? "font-semibold text-status-destructive" : "text-fg-muted"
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

          {/* Soft Blue-Tinted Textarea */}
          <div className="flex-1 flex flex-col gap-1.5">
            <textarea
              id="offer-raw-text"
              name="rawText"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              disabled={isSubmitting}
              placeholder="Tempel isi pesan dari DM, WhatsApp, atau email tawaran kerja sama di sini..."
              aria-label="Pesan tawaran dari brand"
              aria-invalid={Boolean(error || isOverLimit)}
              className={`w-full flex-1 min-h-[210px] lg:min-h-[280px] resize-none lg:resize-y rounded-2xl p-4 text-[14px] leading-relaxed text-fg-primary placeholder:text-slate-400 outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                error || isOverLimit
                  ? "bg-red-50/85 ring-1 ring-red-300"
                  : "bg-brand-primary/6 focus:bg-white focus:ring-2 focus:ring-brand-primary/25"
              }`}
            />
            {error && (
              <p className="px-1 text-[12.5px] font-medium text-status-destructive">
                {error}
              </p>
            )}
          </div>

          {/* Optional Source Platform Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] lg:text-[13px] font-semibold text-fg-secondary mr-1">
              Asal Pesan (Opsional):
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
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${
                    isSelected
                      ? "bg-brand-primary text-white"
                      : "bg-white text-fg-secondary hover:text-brand-primary"
                  }`}
                >
                  {platform}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Hairlined Footer: Safety Notice + Desktop Actions */}
        <div className="hidden lg:flex flex-col gap-4 border-t border-border-default/60 pt-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-fg-primary">
                Perlindungan Pesan &amp; Tautan
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-fg-secondary">
                Tautan dalam pesan brand tidak akan dibuka secara otomatis.
                Semua isi pesan hanya digunakan untuk membantu pemeriksaan
                tawaran, bukan untuk menjalankan perintah di dalamnya.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="strokePrimary"
              isLoading={submittingMode === "analyzeOnly"}
              loadingText="Menganalisis..."
              disabled={isSubmitting}
              onClick={onAnalyzeOnly}
            >
              Analisis Saja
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
              Simpan &amp; Analisis
            </Button>
          </div>
        </div>
      </section>

      {/* Mobile Safety Notice Card */}
      <div className="lg:hidden rounded-3xl bg-white px-5 py-4 shadow-bento flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
          aria-hidden="true"
        />
        <div>
          <p className="text-[14px] font-bold text-fg-primary">
            Perlindungan Pesan &amp; Tautan
          </p>
          <p className="mt-0.5 text-[12.5px] text-fg-secondary leading-relaxed">
            Tautan dalam pesan brand tidak akan dibuka secara otomatis. Semua
            isi pesan hanya digunakan untuk membantu pemeriksaan tawaran, bukan
            untuk menjalankan perintah di dalamnya.
          </p>
        </div>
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
          Simpan &amp; Analisis
        </Button>

        <Button
          type="button"
          variant="strokePrimary"
          fullWidth
          isLoading={submittingMode === "analyzeOnly"}
          loadingText="Menganalisis..."
          disabled={isSubmitting}
          onClick={onAnalyzeOnly}
        >
          Analisis Saja
        </Button>
      </div>
    </div>
  );
}
