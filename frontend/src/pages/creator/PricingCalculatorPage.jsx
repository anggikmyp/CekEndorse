import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { PricingHeader } from "@/features/pricing/components/PricingHeader";
import { PricingParametersCard } from "@/features/pricing/components/PricingParametersCard";
import { PricingSummaryCards } from "@/features/pricing/components/PricingSummaryCards";
import {
  calculateOfferPrice,
  fetchCreatorRateCards,
  upsertCreatorRateCard,
} from "@/features/pricing/services/pricingApi";
import { MOCK_ACTIVE_OFFERS_FOR_PRICING } from "@/features/pricing/services/pricingMock";
import { ApiClientError } from "@/lib/apiClient";

export function PricingCalculatorPage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;
  const initialOfferId = searchParams.get("offerId") || "offer-glownusa";
  const initialOffer =
    MOCK_ACTIVE_OFFERS_FOR_PRICING.find((o) => o.id === initialOfferId) ||
    MOCK_ACTIVE_OFFERS_FOR_PRICING[0];

  const [useSavedRateCard, setUseSavedRateCard] = useState(true);
  const [mobileParamsOpen, setMobileParamsOpen] = useState(false);
  const [form, setForm] = useState({
    offerId: initialOffer.id,
    brandName: initialOffer.brandName,
    categoryLabel: initialOffer.categoryLabel,
    reelsBaseRate: 2_000_000,
    videoBaseRate: 1_800_000,
    contentType: initialOffer.contentType,
    quantity: initialOffer.quantity,
    offeredBudget: initialOffer.offeredBudget,
    usageRightsTier: initialOffer.usageRightsTier,
    exclusivityFee: initialOffer.exclusivityFee,
    includedRevisions: 2,
    requestedRevisions: initialOffer.requestedRevisions,
    minimumPrice: 6_500_000,
  });

  const [result, setResult] = useState(null);
  const [isCalculating, setIsCalculating] = useState(true);
  const [isSavingRateCard, setIsSavingRateCard] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [alert, setAlert] = useState(null);

  const runCalculation = useCallback(
    async (nextForm, nextUseSaved) => {
      setIsCalculating(true);
      try {
        const customUnitRate = nextUseSaved
          ? nextForm.contentType === "reels"
            ? nextForm.reelsBaseRate
            : nextForm.contentType === "video"
              ? nextForm.videoBaseRate
              : undefined
          : undefined;

        const calculated = await calculateOfferPrice({
          useSavedRateCard: nextUseSaved,
          contentItems: [
            {
              type: nextForm.contentType,
              quantity: nextForm.quantity,
              ...(typeof customUnitRate === "number" ? { customUnitRate } : {}),
            },
          ],
          usageRightsTier: nextForm.usageRightsTier,
          exclusivityFee: nextForm.exclusivityFee,
          includedRevisions: nextForm.includedRevisions,
          requestedRevisions: nextForm.requestedRevisions,
          minimumPrice: nextUseSaved ? nextForm.minimumPrice : null,
          offeredBudget: nextForm.offeredBudget,
          currency: "IDR",
        });
        setResult(calculated);
      } catch (error) {
        setAlert({
          tone: "error",
          title: "Gagal menghitung rekomendasi harga",
          message:
            error instanceof ApiClientError
              ? error.message
              : "Terjadi kendala saat menghitung harga. Silakan coba lagi.",
        });
      } finally {
        setIsCalculating(false);
      }
    },
    [],
  );

  // Load saved rate cards on mount and trigger initial calculation
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchCreatorRateCards({ simulateState, signal: controller.signal })
      .then((cards) => {
        if (!active) return;
        setLoadError(null);
        const reelsCard = cards.find((c) => c.contentType === "reels");
        const videoCard = cards.find((c) => c.contentType === "video");
        const hydrated = {
          ...form,
          reelsBaseRate: reelsCard?.baseRate ?? form.reelsBaseRate,
          videoBaseRate: videoCard?.baseRate ?? form.videoBaseRate,
          minimumPrice:
            videoCard?.minimumPrice ??
            reelsCard?.minimumPrice ??
            form.minimumPrice,
        };
        setForm(hydrated);
        runCalculation(hydrated, true);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat rate card privat Anda. Silakan coba lagi.",
        );
        setIsCalculating(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
    // Re-run on simulateState or manual retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulateState, reloadTick]);

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSelectPresetOffer(nextOfferId) {
    const found = MOCK_ACTIVE_OFFERS_FOR_PRICING.find(
      (o) => o.id === nextOfferId,
    );
    if (!found) return;
    const nextForm = {
      ...form,
      offerId: found.id,
      brandName: found.brandName,
      categoryLabel: found.categoryLabel,
      contentType: found.contentType,
      quantity: found.quantity,
      offeredBudget: found.offeredBudget,
      usageRightsTier: found.usageRightsTier,
      exclusivityFee: found.exclusivityFee,
      requestedRevisions: found.requestedRevisions,
    };
    setForm(nextForm);
    runCalculation(nextForm, useSavedRateCard);
  }

  function handleToggleMode(nextUseSaved) {
    setUseSavedRateCard(nextUseSaved);
    setAlert(null);
    runCalculation(form, nextUseSaved);
  }

  async function handleSaveRateCard() {
    setAlert(null);
    setIsSavingRateCard(true);
    try {
      await Promise.all([
        upsertCreatorRateCard({
          contentType: "reels",
          baseRate: form.reelsBaseRate,
          minimumPrice: form.minimumPrice,
          currency: "IDR",
        }),
        upsertCreatorRateCard({
          contentType: "video",
          baseRate: form.videoBaseRate,
          minimumPrice: form.minimumPrice,
          currency: "IDR",
        }),
      ]);
      setAlert({
        tone: "success",
        title: "Daftar Harga Berhasil Disimpan",
        message:
          "Tarif dasar dan harga terendah Anda sudah tersimpan secara pribadi dan tidak terlihat oleh brand.",
      });
      await runCalculation(form, useSavedRateCard);
    } catch (error) {
      setAlert({
        tone: "error",
        title: "Gagal menyimpan rate card",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat menyimpan rate card saat ini.",
      });
    } finally {
      setIsSavingRateCard(false);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        <PricingHeader
          useSavedRateCard={useSavedRateCard}
          onToggleMode={handleToggleMode}
        />

        {loadError && (
          <div className="mb-4 rounded-3xl bg-bg-surface p-5 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Gagal memuat kalkulator harga"
              message={loadError}
            />
            <Button
              type="button"
              variant="white"
              size="sm"
              leftIcon={RefreshCw}
              onClick={() => {
                setLoadError(null);
                setReloadTick((prev) => prev + 1);
              }}
              className="border-0"
            >
              Coba Lagi
            </Button>
          </div>
        )}

        {alert && (
          <div className="mb-4">
            <InlineAlert
              tone={alert.tone}
              title={alert.title}
              message={alert.message}
              className={
                alert.tone === "success"
                  ? "bg-none! bg-emerald-100/85 ring-1 ring-inset ring-emerald-300/80"
                  : ""
              }
            />
          </div>
        )}

        {/* Mobile Layout: Summary & Breakdown First + Toggleable Parameters */}
        <div className="lg:hidden space-y-4 pb-8">
          <PricingSummaryCards result={result} form={form} />

          <button
            type="button"
            onClick={() => setMobileParamsOpen((prev) => !prev)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-bg-surface py-3 text-[13px] font-semibold text-brand-primary shadow-btn"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>
              {mobileParamsOpen
                ? "Sembunyikan Rincian & Daftar Harga"
                : "Ubah Rincian & Daftar Harga"}
            </span>
          </button>

          {mobileParamsOpen && (
            <PricingParametersCard
              form={form}
              onChange={handleFieldChange}
              onSelectPresetOffer={handleSelectPresetOffer}
              useSavedRateCard={useSavedRateCard}
              assumptionsText={
                result?.assumptionsText ||
                "Perkiraan harga dihitung berdasarkan jumlah konten, hak pakai, larangan promosi kompetitor, dan batas revisi."
              }
              isCalculating={isCalculating}
              isSavingRateCard={isSavingRateCard}
              onSaveRateCard={handleSaveRateCard}
              onRecalculate={() => runCalculation(form, useSavedRateCard)}
            />
          )}
        </div>

        {/* Desktop Main White Bento Wrapper (7 cols Parameters + 5 cols Summary & Breakdown) */}
        <div className="hidden lg:flex flex-1 flex-col rounded-[28px] bg-bg-surface p-5 xl:p-6 shadow-bento">
          <div className="grid grid-cols-12 gap-5 flex-1 items-stretch">
            <div className="col-span-7 flex flex-col">
              <PricingParametersCard
                form={form}
                onChange={handleFieldChange}
                onSelectPresetOffer={handleSelectPresetOffer}
                useSavedRateCard={useSavedRateCard}
                assumptionsText={
                  result?.assumptionsText ||
                  "Perkiraan harga dihitung berdasarkan jumlah konten, hak pakai, larangan promosi kompetitor, dan batas revisi."
                }
                isCalculating={isCalculating}
                isSavingRateCard={isSavingRateCard}
                onSaveRateCard={handleSaveRateCard}
                onRecalculate={() => runCalculation(form, useSavedRateCard)}
              />
            </div>

            <div className="col-span-5 flex flex-col">
              <PricingSummaryCards result={result} form={form} />
            </div>
          </div>
        </div>
      </div>
    </CreatorWorkspaceLayout>
  );
}
