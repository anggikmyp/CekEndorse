import { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import {
  AnalysisSkeleton,
  AnalysisStatusActionBanner,
  OfferNotFoundState,
} from "@/features/analysis/components/AnalysisFeedbackStates";
import { AnalysisHeader } from "@/features/analysis/components/AnalysisHeader";
import { AnalysisOverviewStrip } from "@/features/analysis/components/AnalysisOverviewStrip";
import { ExtractionEditorCard } from "@/features/analysis/components/ExtractionEditorCard";
import { RiskCitationListCard } from "@/features/analysis/components/RiskCitationListCard";
import {
  fetchOfferAnalysisDetail,
  runOfferAnalysis,
  saveOfferExtractionCorrections,
} from "@/features/analysis/services/analysisApi";
import {
  createCreatorOffer,
  triggerOfferAnalysis,
} from "@/features/offers/services/offerApi";
import { ApiClientError } from "@/lib/apiClient";

export function OfferDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const isPreviewRoute = id === "preview";
  const initialPreview = isPreviewRoute ? location.state?.previewDetail || null : null;

  const [detail, setDetail] = useState(initialPreview);
  const [draftExtracted, setDraftExtracted] = useState(
    initialPreview?.extracted || null,
  );
  const [isLoading, setIsLoading] = useState(!isPreviewRoute);
  const [isNotFound, setIsNotFound] = useState(
    isPreviewRoute && !initialPreview,
  );
  const [isRunningAnalysis, setIsRunningAnalysis] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPreview, setIsSavingPreview] = useState(false);
  const [highlightedQuote, setHighlightedQuote] = useState(null);
  const [bannerAlert, setBannerAlert] = useState(() => {
    if (location.state?.analysisRetryNeeded) {
      return {
        tone: "warning",
        title: "Tawaran tersimpan, analisis perlu diulang",
        message:
          "Teks tawaran berhasil disimpan. Klik Mulai Analisis untuk menjalankan ekstraksi ulang.",
      };
    }
    return null;
  });

  useEffect(() => {
    if (isPreviewRoute) return;

    const controller = new AbortController();
    let active = true;

    fetchOfferAnalysisDetail(id, { simulateState, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setDraftExtracted(data.extracted);
        setIsNotFound(false);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        if (
          error instanceof ApiClientError &&
          (error.status === 404 || error.status === 403)
        ) {
          setIsNotFound(true);
        } else {
          setBannerAlert({
            tone: "error",
            title: "Gagal memuat detail tawaran",
            message:
              error instanceof ApiClientError
                ? error.message
                : "Terjadi kesalahan saat memuat data tawaran.",
          });
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, isPreviewRoute, simulateState]);

  const isDirty = Boolean(
    detail &&
      draftExtracted &&
      JSON.stringify(detail.extracted) !== JSON.stringify(draftExtracted),
  );

  function handleFieldChange(fieldName, nextValue) {
    setDraftExtracted((prev) => ({
      ...prev,
      [fieldName]: nextValue,
    }));
  }

  function handleCancelCorrections() {
    if (detail?.extracted) {
      setDraftExtracted(detail.extracted);
    }
    setBannerAlert(null);
  }

  async function handleSaveCorrections() {
    if (!detail || !draftExtracted) return;
    setBannerAlert(null);
    setIsSaving(true);

    try {
      const updated = await saveOfferExtractionCorrections(
        detail.id,
        draftExtracted,
      );
      setDetail(updated);
      setDraftExtracted(updated.extracted);
      setBannerAlert({
        tone: "success",
        title: "Koreksi Ekstraksi Tersimpan",
        message: `Data tawaran ${
          updated.extracted?.brandName || ""
        } diperbarui sesuai koreksi Anda.`,
      });
    } catch (error) {
      setBannerAlert({
        tone: "error",
        title: "Gagal menyimpan koreksi",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kesalahan saat menyimpan perubahan.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRunAnalysis() {
    if (!id) return;
    setBannerAlert(null);
    setIsRunningAnalysis(true);

    try {
      const analyzed = await runOfferAnalysis(id);
      setDetail(analyzed);
      setDraftExtracted(analyzed.extracted);
      setBannerAlert({
        tone: "success",
        title: "Analisis selesai!",
        message:
          "Ekstraksi 8 field & pemeriksaan indikasi tanda bahaya siap ditinjau.",
      });
    } catch (error) {
      setDetail((prev) =>
        prev ? { ...prev, analysisStatus: "failed" } : prev,
      );
      setBannerAlert({
        tone: "error",
        title: "Analisis gagal dijalankan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Server tidak merespons saat memproses tawaran. Coba ulangi.",
      });
    } finally {
      setIsRunningAnalysis(false);
    }
  }

  async function handleSavePreviewToList() {
    if (!detail?.rawText || isSavingPreview) return;
    setIsSavingPreview(true);
    setBannerAlert(null);
    try {
      const created = await createCreatorOffer({
        rawText: detail.rawText,
        sourcePlatform: detail.sourcePlatform || "",
      });
      if (created?.id) {
        try {
          await triggerOfferAnalysis(created.id);
        } catch {
          // Offer is saved; user can retry analysis on its persisted page
        }
        navigate(`/creator/offers/${created.id}`, { replace: true });
      }
    } catch (error) {
      setBannerAlert({
        tone: "error",
        title: "Gagal menyimpan ke Daftar Tawaran",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Silakan coba lagi beberapa saat.",
      });
    } finally {
      setIsSavingPreview(false);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      {isLoading ? (
        <AnalysisSkeleton />
      ) : isNotFound || !detail ? (
        <OfferNotFoundState />
      ) : (
        <div className="flex-1 flex flex-col">
          <AnalysisHeader
            brandName={draftExtracted?.brandName}
            analysisStatus={
              isRunningAnalysis ? "running" : detail.analysisStatus
            }
            riskSummary={detail.riskSummary}
            isDirty={isPreviewRoute ? false : isDirty}
            isSaving={isSaving}
            onCancel={handleCancelCorrections}
            onSave={handleSaveCorrections}
          />

          {isPreviewRoute && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-brand-primary/8 px-5 py-3.5 shadow-bento">
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-brand-primary">
                  Mode Analisis Saja (Belum Tersimpan)
                </p>
                <p className="text-[12.5px] text-fg-secondary">
                  Hasil ini hanya pratinjau sementara dan tidak masuk ke Daftar
                  Tawaran Anda.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                isLoading={isSavingPreview}
                loadingText="Menyimpan..."
                onClick={handleSavePreviewToList}
              >
                Simpan ke Daftar Tawaran
              </Button>
            </div>
          )}

          {/* Main Full-Height White Bento Body Card */}
          <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
            <AnalysisStatusActionBanner
              status={detail.analysisStatus}
              isRunning={isRunningAnalysis}
              onRunAnalysis={handleRunAnalysis}
            />

            {bannerAlert && (
              <div className="mb-4">
                <InlineAlert
                  tone={bannerAlert.tone}
                  title={bannerAlert.title}
                  message={bannerAlert.message}
                />
              </div>
            )}

            {/* Row 1: Top Overview Strip (Indikasi Risiko + Anggaran, Deliverable, Jadwal Tayang) */}
            <AnalysisOverviewStrip
              extracted={draftExtracted}
              riskSummary={detail.riskSummary}
            />

            {/* Row 2: Split Bento (7:5) — 8-Field Editor + Risk Citation Cards */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
              <div className="lg:col-span-7 flex flex-col">
                <ExtractionEditorCard
                  extracted={draftExtracted}
                  rawText={detail.rawText}
                  highlightedQuote={highlightedQuote}
                  onFieldChange={handleFieldChange}
                  isDirty={isDirty}
                  isSaving={isSaving}
                  onCancel={handleCancelCorrections}
                  onSave={handleSaveCorrections}
                />
              </div>

              <div className="lg:col-span-5 flex flex-col">
                <RiskCitationListCard
                  offerId={detail.id}
                  riskFlags={detail.riskFlags}
                  selectedQuote={highlightedQuote}
                  onSelectQuote={setHighlightedQuote}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </CreatorWorkspaceLayout>
  );
}
