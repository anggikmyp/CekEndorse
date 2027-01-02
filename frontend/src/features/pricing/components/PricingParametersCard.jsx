import { Minus, Plus, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectCard } from "@/components/ui/SelectCard";
import {
  CONTENT_TYPE_OPTIONS,
  EXCLUSIVITY_OPTIONS,
  MOCK_ACTIVE_OFFERS_FOR_PRICING,
  USAGE_RIGHTS_OPTIONS,
} from "../services/pricingMock";

const INPUT_BASE =
  "h-10 w-full rounded-xl bg-brand-primary/6 px-3.5 text-[13.5px] font-semibold text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition disabled:opacity-50";

function parseDigits(value) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function formatNumberId(num) {
  const safe = Number(num) || 0;
  return new Intl.NumberFormat("id-ID").format(safe);
}

/**
 * Left Column Bento Card (7 cols): Rincian Tawaran & Daftar Harga Pribadi.
 * Clean aligned h-10 inputs, hairline section dividers, zero cramped nested tiles.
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
      aria-label="Rincian Tawaran dan Daftar Harga"
      className="rounded-3xl bg-white p-5 lg:p-6 shadow-bento flex flex-col justify-between h-full gap-5"
    >
      <div className="space-y-5">
        {/* Card Header */}
        <div className="border-b border-border-default/60 pb-4">
          <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
            Rincian Tawaran &amp; Daftar Harga
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            Sesuaikan rincian di bawah untuk melihat perkiraan harga yang pas.
          </p>
        </div>

        {/* Section 1: Tawaran & Konten */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="pricing-offer-select"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Pilih Tawaran
            </label>
            <SelectCard
              id="pricing-offer-select"
              name="offerId"
              value={form.offerId}
              onChange={(val) => onSelectPresetOffer(val)}
              options={MOCK_ACTIVE_OFFERS_FOR_PRICING.map((o) => ({
                value: o.id,
                label: o.brandName,
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="pricing-offered-budget"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Tawaran dari Brand (Opsional)
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-[13px] font-semibold text-fg-muted">
                Rp
              </span>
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
                className={`${INPUT_BASE} pl-10 tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pricing-content-type"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Jumlah &amp; Jenis Konten
            </label>
            <div className="grid grid-cols-[76px_1fr] gap-2">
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
                className={`${INPUT_BASE} text-center tabular-nums`}
              />
              <SelectCard
                id="pricing-content-type"
                name="contentType"
                value={form.contentType}
                onChange={(val) => onChange("contentType", val)}
                options={CONTENT_TYPE_OPTIONS}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pricing-usage-rights"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Hak Pakai Konten
            </label>
            <SelectCard
              id="pricing-usage-rights"
              name="usageRightsTier"
              value={form.usageRightsTier}
              onChange={(val) => onChange("usageRightsTier", val)}
              options={USAGE_RIGHTS_OPTIONS}
            />
          </div>

          <div>
            <label
              htmlFor="pricing-exclusivity"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Larangan Promosi Kompetitor
            </label>
            <SelectCard
              id="pricing-exclusivity"
              name="exclusivityFee"
              value={form.exclusivityFee}
              onChange={(val) => onChange("exclusivityFee", Number(val))}
              options={EXCLUSIVITY_OPTIONS}
            />
          </div>

          <div>
            <label
              htmlFor="pricing-included-revisions"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Batas Revisi
            </label>
            <div className="flex h-10 w-full items-center justify-between gap-2 rounded-xl bg-brand-primary/6 px-2 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-primary/25">
              <button
                type="button"
                disabled={(form.includedRevisions ?? 0) <= 0}
                onClick={() =>
                  onChange(
                    "includedRevisions",
                    Math.max(0, (Number(form.includedRevisions) || 0) - 1),
                  )
                }
                aria-label="Kurangi batas revisi"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-fg-secondary shadow-btn transition-colors hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center gap-1 min-w-0">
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
                  className="no-spinner w-10 bg-transparent text-center text-[13.5px] font-bold text-fg-primary tabular-nums focus:outline-none"
                />
                <span className="text-[12.5px] font-medium text-fg-muted">
                  kali
                </span>
              </div>

              <button
                type="button"
                disabled={(form.includedRevisions ?? 0) >= 20}
                onClick={() =>
                  onChange(
                    "includedRevisions",
                    Math.min(20, (Number(form.includedRevisions) || 0) + 1),
                  )
                }
                aria-label="Tambah batas revisi"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-fg-secondary shadow-btn transition-colors hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Section 2: Daftar Harga Pribadi (Opsional) */}
        <div className="border-t border-border-default/60 pt-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-fg-primary">
              Daftar Harga Pribadi (Opsional)
            </h3>
            {!useSavedRateCard && (
              <span className="text-[12px] text-fg-muted">
                Sedang memakai perkiraan otomatis
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="pricing-reels-base-rate"
                className="mb-1.5 block text-[12px] font-medium text-fg-secondary"
              >
                Tarif IG Reels
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-[12.5px] font-semibold text-fg-muted">
                  Rp
                </span>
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
                  className={`${INPUT_BASE} pl-9 tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pricing-video-base-rate"
                className="mb-1.5 block text-[12px] font-medium text-fg-secondary"
              >
                Tarif Video TikTok
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-[12.5px] font-semibold text-fg-muted">
                  Rp
                </span>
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
                  className={`${INPUT_BASE} pl-9 tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pricing-minimum-price"
                className="mb-1.5 block text-[12px] font-medium text-fg-secondary"
              >
                Harga Terendah
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-[12.5px] font-semibold text-fg-muted">
                  Rp
                </span>
                <input
                  id="pricing-minimum-price"
                  name="minimumPrice"
                  type="text"
                  inputMode="numeric"
                  disabled={!useSavedRateCard}
                  value={formatNumberId(form.minimumPrice)}
                  onChange={(e) =>
                    onChange(
                      "minimumPrice",
                      Math.min(1_000_000_000, parseDigits(e.target.value)),
                    )
                  }
                  className={`${INPUT_BASE} pl-9 tabular-nums`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Hairlined Footer: Note + Action Buttons */}
      <div className="space-y-4 border-t border-border-default/60 pt-4">
        <p className="text-[12px] leading-relaxed text-fg-muted">
          <strong className="font-semibold text-fg-secondary">Catatan:</strong>{" "}
          {assumptionsText}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-3">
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
              Simpan Daftar Harga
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
            Hitung Ulang
          </Button>
        </div>
      </div>
    </section>
  );
}
