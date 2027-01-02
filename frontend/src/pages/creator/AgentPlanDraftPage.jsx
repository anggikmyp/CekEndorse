import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bell, Save, ShieldCheck } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { createApprovalFromDraft } from "@/features/approvals/services/approvalsApi";
import {
  DEFAULT_AGENT_PLAN,
  loadSavedInternalDraft,
  saveInternalDraft,
} from "@/features/approvals/services/approvalsMock";
import { ApiClientError } from "@/lib/apiClient";

export function AgentPlanDraftPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const offerId = searchParams.get("offerId") || DEFAULT_AGENT_PLAN.offerId;
  const recommendedPriceParam = Number(searchParams.get("recommendedPrice"));
  const proposedPrice =
    recommendedPriceParam > 0
      ? recommendedPriceParam
      : DEFAULT_AGENT_PLAN.proposedPrice;

  const [draftText, setDraftText] = useState(loadSavedInternalDraft);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  function handleSaveInternalDraft() {
    saveInternalDraft(draftText);
    setAlert({
      tone: "success",
      title: "Draf Internal Tersimpan",
      message:
        "Perubahan draf tersimpan secara privat. Belum ada pesan yang dikirim atau terlihat oleh Brand.",
    });
  }

  async function handleSubmitToApprovalGate() {
    if (!draftText.trim()) {
      setAlert({
        tone: "warning",
        title: "Draf balasan tidak boleh kosong",
        message: "Tulis atau lengkapi isi draf balasan sebelum diajukan ke Approval Gate.",
      });
      return;
    }

    setAlert(null);
    setIsSubmitting(true);
    try {
      saveInternalDraft(draftText);
      const created = await createApprovalFromDraft({
        offerId,
        brandName: DEFAULT_AGENT_PLAN.brandName,
        proposedPrice,
        proposedLicense: DEFAULT_AGENT_PLAN.proposedLicense,
        proposedScheduleWib: DEFAULT_AGENT_PLAN.proposedScheduleWib,
        draftMessage: draftText.trim(),
      });
      navigate(`/creator/approvals/${encodeURIComponent(created.id)}`);
    } catch (error) {
      setAlert({
        tone: "error",
        title: "Gagal mengajukan ke Approval Gate",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kendala saat membuat permintaan approval.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Rencana &amp; Draf Balasan
            </h1>
            <span className="shrink-0 rounded-full bg-brand-primary/8 px-3 py-1 text-[11.5px] font-semibold text-fg-secondary">
              Belum dikirim
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to="/creator/approvals"
                title="Kembali ke Approval Queue"
                aria-label="Kembali ke Approval Queue"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                  Rencana Agen &amp; Draf Balasan
                </h1>
                <p className="mt-0.5 text-[13.5px] text-fg-muted">
                  Pemisahan tegas antara Rekomendasi Agen dan Aksi Eksternal.
                  Draf tidak terlihat oleh Brand sebelum disetujui.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="rounded-full bg-brand-primary/8 px-4 py-2 text-[12.5px] font-semibold text-fg-primary">
                Status Draf: Belum dikirim
              </span>
              <Link
                to="/creator/approvals"
                title="Approval Queue"
                aria-label="Buka Approval Queue"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {alert && (
          <div className="mb-4">
            <InlineAlert
              tone={alert.tone}
              title={alert.title}
              message={alert.message}
            />
          </div>
        )}

        {/* Mobile Stack matching reference PNG */}
        <div className="lg:hidden space-y-4 pb-8">
          <section
            aria-label="Rekomendasi Agen"
            className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 text-white shadow-bento space-y-1.5"
          >
            <h2 className="text-[16px] font-bold text-white">
              Rekomendasi: {DEFAULT_AGENT_PLAN.shortRecommendation} ·{" "}
              {DEFAULT_AGENT_PLAN.externalActionsCount} Aksi Keluar
            </h2>
            <p className="text-[13px] text-white/85 leading-relaxed">
              Ajukan Rp {new Intl.NumberFormat("id-ID").format(proposedPrice)},
              batasi hak pakai 90 hari, dan usulkan slot 29 Des 2026 (WIB).
            </p>
          </section>

          <section
            aria-label="Draf Internal"
            className="rounded-3xl bg-bg-surface p-5 shadow-bento space-y-2.5"
          >
            <label
              htmlFor="mobile-agent-draft"
              className="block text-[15px] font-bold text-fg-primary"
            >
              Draf Internal (Tidak terlihat Brand)
            </label>
            <textarea
              id="mobile-agent-draft"
              name="mobileDraftText"
              rows={6}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="w-full rounded-2xl bg-brand-primary/6 p-3.5 text-[13.5px] text-fg-primary leading-relaxed focus:bg-bg-surface focus:outline-none focus:ring-2 focus:ring-brand-primary/25 resize-y"
            />
          </section>

          <Button
            type="button"
            variant="primary"
            fullWidth
            rightIcon={ArrowRight}
            isLoading={isSubmitting}
            loadingText="Mengajukan..."
            onClick={handleSubmitToApprovalGate}
          >
            Ajukan ke Approval Gate
          </Button>
        </div>

        {/* Desktop Split Bento (5 cols Agent Plan + 7 cols Draft Editor) */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-5 flex-1 items-stretch">
          {/* Left Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Top Blue Card: Rekomendasi Agen */}
            <section
              aria-label="Rekomendasi Agen"
              className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[19px] font-bold tracking-[-0.015em] text-white">
                  Rekomendasi: {DEFAULT_AGENT_PLAN.recommendation}
                </h2>
                <span className="shrink-0 rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white">
                  Rekomendasi Saja
                </span>
              </div>

              <p className="text-[13px] text-white/90 leading-relaxed">
                Alasan: {DEFAULT_AGENT_PLAN.reason}
              </p>

              <div className="rounded-2xl bg-white/12 ring-1 ring-inset ring-white/25 p-4 space-y-2">
                <p className="text-[12px] font-bold text-white">
                  Langkah Disarankan (Belum Dijalankan):
                </p>
                <ol className="space-y-1.5 text-[12.5px] text-white/90 list-decimal list-inside">
                  {DEFAULT_AGENT_PLAN.suggestedSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </section>

            {/* Bottom White Card: 0 Aksi Keluar */}
            <section
              aria-label="Aksi Eksternal yang Dijalankan Agen"
              className="flex-1 rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-col justify-between gap-4"
            >
              <h2 className="text-[16px] font-bold text-fg-primary">
                Aksi Eksternal yang Dijalankan Agen
              </h2>

              <div className="rounded-2xl bg-brand-primary/6 p-5 space-y-2">
                <p className="text-[28px] font-bold tracking-[-0.02em] text-status-success tabular-nums leading-none">
                  {DEFAULT_AGENT_PLAN.externalActionsCount} Aksi Keluar
                </p>
                <p className="text-[13px] text-fg-secondary leading-relaxed">
                  Agen belum mengirim pesan, mengubah jadwal publik, atau
                  menghubungi Brand. Semua eksekusi menunggu Approval Gate Anda.
                </p>
              </div>
            </section>
          </div>

          {/* Right Column (7 cols): Editor Draf Balasan */}
          <section
            aria-label="Editor Draf Balasan Bahasa Indonesia"
            className="lg:col-span-7 rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-col justify-between gap-4"
          >
            <div className="flex-1 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
                    Editor Draf Balasan (Bahasa Indonesia)
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-fg-muted">
                    Tujuan: {DEFAULT_AGENT_PLAN.recipient} · Privat, tidak
                    terlihat Brand
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-brand-primary/8 px-3 py-1 text-[11.5px] font-semibold text-fg-secondary">
                  Belum dikirim
                </span>
              </div>

              <textarea
                id="desktop-agent-draft"
                name="desktopDraftText"
                aria-label="Editor Draf Balasan Bahasa Indonesia"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={11}
                className="flex-1 w-full min-h-[260px] rounded-2xl bg-brand-primary/6 p-5 text-[14px] text-fg-primary leading-relaxed focus:bg-bg-surface focus:outline-none focus:ring-2 focus:ring-brand-primary/25 resize-y"
              />

              <div className="flex items-center gap-2.5 rounded-2xl bg-brand-primary/6 px-4 py-3 text-[12.5px] font-medium text-fg-primary">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-brand-primary"
                  aria-hidden="true"
                />
                <span>
                  Draf ini bersifat internal. Balasan baru dikirim ke Brand
                  setelah Anda meninjau payload dan menyetujui di Approval Gate.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <Button
                type="button"
                variant="strokePrimary"
                size="sm"
                leftIcon={Save}
                onClick={handleSaveInternalDraft}
                className="min-h-11 px-5"
              >
                Simpan Draf Internal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                rightIcon={ArrowRight}
                isLoading={isSubmitting}
                loadingText="Mengajukan..."
                onClick={handleSubmitToApprovalGate}
                className="min-h-11 px-5"
              >
                Ajukan ke Approval Gate
              </Button>
            </div>
          </section>
        </div>
      </div>
    </CreatorWorkspaceLayout>
  );
}
