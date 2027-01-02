import { Lock, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  CONTENT_TYPE_OPTIONS,
  EXCLUSIVITY_OPTIONS,
  MOCK_ACTIVE_OFFERS_FOR_PRICING,
  USAGE_RIGHTS_OPTIONS,
} from "../services/pricingMock";

function parseDigits(value) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function formatNumberId(num) {
  const safe = Number(num) || 0;
  return new Intl.NumberFormat("id-ID").format(safe);
}

/**
 * Left Column Bento Card (7 cols): Parameter Tawaran & Rate Card Privat (Hanya Anda).
 * - 6 translucent blue-tinted tiles matching ExtractionEditorCard & desktop reference PNG
 * - Catatan Asumsi Perhitungan (PRD 9.3) box
 * - Simpan Rate Card + Hitung Ulang Rekomendasi actions
 */
export function PricingParametersCard({
  form,
  onChange,
  onSelectPresetOffer,
  useSavedRateCard,
  assumptionsText,
  isCalculating,
  isSavingRateCard,
  onSaveRateCard,
  onRecalculate,
}) {
  return (
    <section
      aria-label="Parameter Tawaran dan Rate Card Privat"
      className="rounded-3xl bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento flex flex-col justify-between h-full gap-5"
    >
      <div className="space-y-4">
        {/* Card Header + Isolation Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="text-[17px] lg:text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
            Parameter Tawaran &amp; Rate Card Privat (Hanya Anda)
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/8 px-3 py-1 text-[11.5px] font-semibold text-brand-primary">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Terisolasi dari Brand &amp; Admin</span>
          </span>
        </div>

        {/* 2-Column 6-Tile Input Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Tile 1: Tarif Dasar IG Reels */}
          <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3 transition-colors hover:bg-brand-primary/10 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
            <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
              Tarif Dasar IG Reels (Opsional)
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-bold text-fg-secondary">Rp</span>
              <input
                id="pricing-reels-base-rate"
                name="reelsBaseRate"
                type="text"
                inputMode="numeric"
                disabled={!useSavedRateCard}
                value={formatNumberId(form.reelsBaseRate)}
                onChange={(e) =>
                  onChange(
                    "reelsBaseRate",
                    Math.min(1_000_000_000, parseDigits(e.target.value)),
                  )
                }
                aria-label="Tarif Dasar IG Reels"
                className="w-full bg-transparent text-[14.5px] font-bold text-fg-primary tabular-nums focus:outline-none disabled:opacity-50"
              />
              <span className="shrink-0 text-[12px] text-fg-muted">/ video</span>
            </div>
          </label>

          {/* Tile 2: Tarif Dasar TikTok Video */}
          <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3 transition-colors hover:bg-brand-primary/10 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
            <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
              Tarif Dasar TikTok Video (Opsional)
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-bold text-fg-secondary">Rp</span>
              <input
                id="pricing-video-base-rate"
                name="videoBaseRate"
                type="text"
                inputMode="numeric"
                disabled={!useSavedRateCard}
                value={formatNumberId(form.videoBaseRate)}
                onChange={(e) =>
                  onChange(
                    "videoBaseRate",
                    Math.min(1_000_000_000, parseDigits(e.target.value)),
                  )
                }
                aria-label="Tarif Dasar TikTok Video"
                className="w-full bg-transparent text-[14.5px] font-bold text-fg-primary tabular-nums focus:outline-none disabled:opacity-50"
              />
              <span className="shrink-0 text-[12px] text-fg-muted">/ video</span>
            </div>
          </label>

          {/* Tile 3: Tawaran Aktif + Jumlah & Jenis Konten */}
          <div className="rounded-2xl bg-brand-primary/6 px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="pricing-offer-select"
                className="text-[11.5px] font-medium text-fg-muted"
              >
                Tawaran Aktif
              </label>
              <select
                id="pricing-offer-select"
                value={form.offerId}
                onChange={(e) => onSelectPresetOffer(e.target.value)}
                className="bg-transparent text-[11.5px] font-semibold text-brand-primary focus:outline-none cursor-pointer"
              >
                {MOCK_ACTIVE_OFFERS_FOR_PRICING.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.brandName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="pricing-quantity"
                name="quantity"
                type="number"
                min={1}
                max={100}
                value={form.quantity}
                onChange={(e) =>
                  onChange(
                    "quantity",
                    Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                  )
                }
                aria-label="Jumlah konten"
                className="w-14 rounded-lg bg-bg-surface px-2.5 py-1 text-[14px] font-bold text-fg-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-primary/25"
              />
              <select
                id="pricing-content-type"
                name="contentType"
                value={form.contentType}
                onChange={(e) => onChange("contentType", e.target.value)}
                aria-label="Jenis konten"
                className="flex-1 bg-transparent text-[14px] font-bold text-fg-primary focus:outline-none cursor-pointer"
              >
                {CONTENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tile 4: Hak Pakai Iklan Berbayar (Highlighted softly in blue) */}
          <label className="block rounded-2xl bg-brand-primary/10 px-4 py-3 transition-colors hover:bg-brand-primary/14 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/30">
            <span className="block text-[11.5px] font-medium text-brand-primary mb-1">
              Hak Pakai Iklan Berbayar (Ad Usage)
            </span>
            <select
              id="pricing-usage-rights"
              name="usageRightsTier"
              value={form.usageRightsTier}
              onChange={(e) => onChange("usageRightsTier", e.target.value)}
              aria-label="Hak Pakai Iklan Berbayar"
              className="w-full bg-transparent text-[14px] font-bold text-brand-primary focus:outline-none cursor-pointer"
            >
              {USAGE_RIGHTS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="text-fg-primary">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* Tile 5: Eksklusivitas Kategori */}
          <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3 transition-colors hover:bg-brand-primary/10 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
            <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
              Eksklusivitas Kategori ({form.categoryLabel || "Umum"})
            </span>
            <select
              id="pricing-exclusivity"
              name="exclusivityFee"
              value={form.exclusivityFee}
              onChange={(e) => onChange("exclusivityFee", Number(e.target.value))}
              aria-label="Eksklusivitas Kategori"
              className="w-full bg-transparent text-[14px] font-bold text-fg-primary focus:outline-none cursor-pointer"
            >
              {EXCLUSIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* Tile 6: Batas Revisi & Harga Minimum Privat */}
          <div className="rounded-2xl bg-brand-primary/6 px-4 py-3 space-y-1">
            <span className="block text-[11.5px] font-medium text-fg-muted">
              Batas Revisi &amp; Harga Minimum Privat
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-fg-secondary shrink-0">
                Maks
              </span>
              <input
                id="pricing-included-revisions"
                name="includedRevisions"
                type="number"
                min={0}
                max={20}
                value={form.includedRevisions}
                onChange={(e) =>
                  onChange(
                    "includedRevisions",
                    Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                  )
                }
                aria-label="Batas revisi termasuk"
                className="w-11 rounded-lg bg-bg-surface px-2 py-0.5 text-[13.5px] font-bold text-fg-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-primary/25"
              />
              <span className="text-[13px] text-fg-muted shrink-0">x · Min Rp</span>
              <input
                id="pricing-minimum-price"
                name="minimumPrice"
                type="text"
                inputMode="numeric"
                value={formatNumberId(form.minimumPrice)}
                onChange={(e) =>
                  onChange(
                    "minimumPrice",
                    Math.min(1_000_000_000, parseDigits(e.target.value)),
                  )
                }
                aria-label="Harga Minimum Privat"
                className="w-full min-w-0 bg-transparent text-[13.5px] font-bold text-fg-primary tabular-nums focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Per-Offer Budget Input (Editable comparison baseline, works with or without rate card) */}
        <label className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl bg-brand-primary/6 px-4 py-3 transition-colors hover:bg-brand-primary/10 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
          <span className="text-[12px] font-semibold text-fg-secondary shrink-0">
            Anggaran Tawaran Masuk (Opsional):
          </span>
          <div className="flex items-center gap-1.5 min-w-[140px]">
            <span className="text-[14px] font-bold text-fg-secondary">Rp</span>
            <input
              id="pricing-offered-budget"
              name="offeredBudget"
              type="text"
              inputMode="numeric"
              value={formatNumberId(form.offeredBudget)}
              onChange={(e) =>
                onChange(
                  "offeredBudget",
                  Math.min(1_000_000_000, parseDigits(e.target.value)),
                )
              }
              aria-label="Anggaran Tawaran Masuk"
              className="w-32 bg-transparent text-[14.5px] font-bold text-fg-primary tabular-nums focus:outline-none"
            />
          </div>
        </label>

        {/* Catatan Asumsi Perhitungan (PRD 9.3) */}
        <div className="rounded-2xl bg-brand-primary/6 p-4 space-y-1">
          <p className="text-[12.5px] font-bold text-fg-primary">
            Catatan Asumsi Perhitungan (PRD 9.3)
          </p>
          <p className="text-[12.5px] text-fg-secondary leading-relaxed">
            {assumptionsText}
          </p>
        </div>
      </div>

      {/* Footer Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        {useSavedRateCard && (
          <Button
            type="button"
            variant="strokePrimary"
            size="sm"
            leftIcon={Save}
            isLoading={isSavingRateCard}
            loadingText="Menyimpan..."
            onClick={onSaveRateCard}
            className="min-h-11 px-5"
          >
            Simpan Rate Card
          </Button>
        )}

        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={RefreshCw}
          isLoading={isCalculating}
          loadingText="Menghitung..."
          onClick={onRecalculate}
          className="min-h-11 px-5"
        >
          Hitung Ulang Rekomendasi
        </Button>
      </div>
    </section>
  );
}
