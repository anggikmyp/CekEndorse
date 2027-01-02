import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { previewOfferAnalysis } from "@/features/analysis/services/analysisApi";
import { OfferInspectionInfoCard } from "@/features/offers/components/OfferInspectionInfoCard";
import { OfferIntakeHeader } from "@/features/offers/components/OfferIntakeHeader";
import { OfferTextareaCard } from "@/features/offers/components/OfferTextareaCard";
import {
  createCreatorOffer,
  triggerOfferAnalysis,
} from "@/features/offers/services/offerApi";
import { validateOfferIntake } from "@/features/offers/utils/offerValidation";
import { ApiClientError } from "@/lib/apiClient";

export function OfferIntakePage() {
  const navigate = useNavigate();
  const [rawText, setRawText] = useState("");
  const [sourcePlatform, setSourcePlatform] = useState("");
  const [fieldError, setFieldError] = useState(null);
  const [formAlert, setFormAlert] = useState(null);
  const [submittingMode, setSubmittingMode] = useState(null); // "saveOnly" | "analyze" | null

  function handleRawTextChange(value) {
    setRawText(value);
    if (fieldError) setFieldError(null);
    if (formAlert) setFormAlert(null);
  }

  async function submitOffer(mode) {
    setFormAlert(null);

    const errors = validateOfferIntake({ rawText, sourcePlatform });
    if (errors.rawText) {
      setFieldError(errors.rawText);
      return;
    }

    setFieldError(null);
    setSubmittingMode(mode);

    try {
      if (mode === "analyzeOnly") {
        const previewDetail = await previewOfferAnalysis({
          rawText,
          sourcePlatform,
        });
        navigate("/creator/offers/preview", {
          state: { previewDetail, isPreviewOnly: true },
        });
        return;
      }

      const created = await createCreatorOffer({ rawText, sourcePlatform });

      if (mode === "analyze" && created?.id) {
        try {
          await triggerOfferAnalysis(created.id);
        } catch {
          // Offer is already saved safely; navigate to detail so user can retry analysis there
          navigate(`/creator/offers/${created.id}`, {
            replace: true,
            state: { analysisRetryNeeded: true },
          });
          return;
        }
      }

      if (created?.id) {
        navigate(`/creator/offers/${created.id}`, { replace: true });
      } else {
        navigate("/creator/offers", { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 400 && error.details?.fieldErrors?.rawText?.[0]) {
          setFieldError(error.details.fieldErrors.rawText[0]);
        } else if (error.status === 429) {
          setFormAlert({
            tone: "warning",
            title: "Terlalu banyak permintaan",
            message:
              "Batas pengiriman tawaran tercapai sementara. Tunggu beberapa menit sebelum mencoba lagi.",
          });
        } else {
          setFormAlert({
            tone: "error",
            title: "Gagal menyimpan tawaran",
            message: error.message,
          });
        }
      } else {
        setFormAlert({
          tone: "error",
          title: "Terjadi kesalahan",
          message: "Gagal menyimpan tawaran. Silakan coba lagi.",
        });
      }
    } finally {
      setSubmittingMode(null);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        <OfferIntakeHeader charCount={rawText.length} />

        <div className="flex-1 flex flex-col rounded-[24px] lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col">
              <OfferTextareaCard
                rawText={rawText}
                onRawTextChange={handleRawTextChange}
                sourcePlatform={sourcePlatform}
                onSourcePlatformChange={setSourcePlatform}
                error={fieldError}
                formAlert={formAlert}
                submittingMode={submittingMode}
                onAnalyzeOnly={() => submitOffer("analyzeOnly")}
                onSaveAndAnalyze={() => submitOffer("analyze")}
              />
            </div>

            <div className="hidden lg:flex lg:col-span-4 flex-col">
              <div className="flex-1 flex flex-col [&>section]:flex-1">
                <OfferInspectionInfoCard />
              </div>
            </div>
          </div>
        </div>
      </div>
    </CreatorWorkspaceLayout>
  );
}
