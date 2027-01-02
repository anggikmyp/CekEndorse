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
      title: "Draf berhasil disimpan",
      message:
        "Perubahan draf sudah tersimpan secara pribadi. Belum ada pesan yang dikirim ke brand.",
    });
  }

  async function handleSubmitToApprovalGate() {
    if (!draftText.trim()) {
      setAlert({
        tone: "warning",
        title: "Isi balasan masih kosong",
        message: "Tulis atau lengkapi isi balasan terlebih dahulu sebelum melanjutkan.",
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
        title: "Gagal melanjutkan ke persetujuan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kendala saat menyiapkan halaman persetujuan.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Saran &amp; Draf Balasan
            </h1>
            <span className="shrink-0 rounded-full bg-brand-primary/10 px-3 py-1 text-[11.5px] font-semibold text-brand-primary">
              Belum dikirim
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to="/creator/approvals"
                title="Kembali ke Daftar Persetujuan"
                aria-label="Kembali ke Daftar Persetujuan"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                  Saran &amp; Draf Balasan
                </h1>
                <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                  Tinjau saran negosiasi dan sesuaikan isi pesan Anda. Brand
                  tidak bisa melihat draf ini sebelum Anda menyetujuinya.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex h-11 items-center rounded-full bg-brand-primary/10 px-4 text-[13px] font-semibold text-brand-primary">
                Belum Dikirim
              </span>
              <Link
                to="/creator/approvals"
                title="Daftar Persetujuan"
                aria-label="Buka Daftar Persetujuan"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell
                  className="h-[19px] w-[19px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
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

        {/* Mobile Stack */}
        <div className="lg:hidden space-y-4 pb-8">
          <section
            aria-label="Saran Negosiasi"
            className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 text-white shadow-bento space-y-1.5"
          >
            <h2 className="text-[16px] font-bold text-white">
              Saran: {DEFAULT_AGENT_PLAN.shortRecommendation}
            </h2>
            <p className="text-[13px] text-white/88 leading-relaxed">
              Ajukan Rp {new Intl.NumberFormat("id-ID").format(proposedPrice)},
              batasi hak pakai 90 hari, dan usulkan jadwal tayang 29 Des 2026
              WIB.
            </p>
          </section>

          <section
            aria-label="Tulis Draf Balasan"
            className="rounded-3xl bg-bg-surface p-5 shadow-bento space-y-2.5"
          >
            <label
              htmlFor="mobile-agent-draft"
              className="block text-[15px] font-bold text-fg-primary"
            >
              Isi Balasan (Hanya Terlihat oleh Anda)
            </label>
            <textarea
              id="mobile-agent-draft"
              name="mobileDraftText"
              rows={6}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="w-full rounded-2xl bg-brand-primary/6 p-3.5 text-[13.5px] text-fg-primary leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 resize-y"
            />
          </section>

          <Button
            type="button"
            variant="primary"
            fullWidth
            rightIcon={ArrowRight}
            isLoading={isSubmitting}
            loadingText="Menyiapkan..."
            onClick={handleSubmitToApprovalGate}
          >
            Lanjut ke Persetujuan
          </Button>
        </div>

        {/* Desktop Main White Bento Wrapper */}
        <div className="hidden lg:flex flex-1 flex-col rounded-[28px] bg-bg-surface p-5 xl:p-6 shadow-bento">
          <div className="grid grid-cols-12 gap-5 flex-1 items-stretch">
            {/* Left Column (5 cols): Single Full-Height Blue Card (Saran + Jaminan Belum Terkirim) */}
            <section
              aria-label="Saran Negosiasi"
              className="col-span-5 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 xl:p-7 text-white shadow-bento flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[18px] xl:text-[19px] font-bold tracking-[-0.015em] text-white">
                    Saran: {DEFAULT_AGENT_PLAN.recommendation}
                  </h2>
                  <span className="shrink-0 rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white">
                    Saran Saja
                  </span>
                </div>

                <p className="text-[13px] text-white/90 leading-relaxed">
                  {DEFAULT_AGENT_PLAN.reason}
                </p>

                <div className="border-t border-white/15 pt-4">
                  <p className="text-[12px] font-bold text-white/95">
                    Langkah yang Disarankan:
                  </p>
                  <ol className="mt-2.5 space-y-2.5 text-[13px] leading-relaxed text-white/90">
                    {DEFAULT_AGENT_PLAN.suggestedSteps.map((step, idx) => (
                      <li key={step} className="flex items-start gap-2.5">
                        <span className="mt-0.5 text-[11.5px] font-bold text-white/75 tabular-nums">
                          0{idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Integrated Human-in-the-Loop Guarantee */}
              <div className="border-t border-white/15 pt-4 flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-white">
                    Belum Ada Pesan Terkirim
                  </p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-white/85">
                    CekEndorse tidak pernah mengirim pesan atau mengubah jadwal
                    secara otomatis tanpa persetujuan Anda.
                  </p>
                </div>
              </div>
            </section>

            {/* Right Column (7 cols): Editor Draf Balasan */}
            <section
              aria-label="Tulis dan Sesuaikan Balasan"
              className="col-span-7 rounded-3xl bg-white p-6 shadow-bento flex flex-col justify-between gap-5"
            >
              <div className="flex-1 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3 border-b border-border-default/60 pb-4">
                  <div>
                    <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
                      Tulis &amp; Sesuaikan Balasan
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-fg-muted">
                      Untuk: {DEFAULT_AGENT_PLAN.recipient} · Hanya terlihat
                      oleh Anda
                    </p>
                  </div>

                  <span className="shrink-0 text-[12px] font-semibold text-brand-primary">
                    Draf Pribadi
                  </span>
                </div>

                <textarea
                  id="desktop-agent-draft"
                  name="desktopDraftText"
                  aria-label="Isi draf balasan ke brand"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={11}
                  className="flex-1 w-full min-h-[250px] rounded-2xl bg-brand-primary/6 p-4.5 text-[14px] text-fg-primary leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 resize-y transition"
                />
              </div>

              {/* Clean Hairlined Footer: Privacy Note + Actions */}
              <div className="flex flex-col gap-4 border-t border-border-default/60 pt-4">
                <div className="flex items-start gap-2.5 text-[12.5px] text-fg-secondary">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Draf ini hanya terlihat oleh Anda. Pesan baru akan dikirim
                    ke brand setelah Anda meninjau ulang dan menekan setuju.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="strokePrimary"
                    size="sm"
                    leftIcon={Save}
                    onClick={handleSaveInternalDraft}
                    className="min-h-11 px-5"
                  >
                    Simpan Draf
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    rightIcon={ArrowRight}
                    isLoading={isSubmitting}
                    loadingText="Menyiapkan..."
                    onClick={handleSubmitToApprovalGate}
                    className="min-h-11 px-5"
                  >
                    Lanjut ke Persetujuan
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </CreatorWorkspaceLayout>
  );
}
