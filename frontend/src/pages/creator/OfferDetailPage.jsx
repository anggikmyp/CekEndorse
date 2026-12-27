import { useEffect, useState } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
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
import { ApiClientError } from "@/lib/apiClient";

export function OfferDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [detail, setDetail] = useState(null);
  const [draftExtracted, setDraftExtracted] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isRunningAnalysis, setIsRunningAnalysis] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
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
  }, [id, simulateState]);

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
            isDirty={isDirty}
            isSaving={isSaving}
            onCancel={handleCancelCorrections}
            onSave={handleSaveCorrections}
          />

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
