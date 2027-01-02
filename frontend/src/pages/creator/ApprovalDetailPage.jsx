import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Pencil,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApprovalConfirmModal } from "@/features/approvals/components/ApprovalConfirmModal";
import {
  approveAndExecuteApproval,
  fetchApprovalDetail,
  rejectApprovalAction,
  updateApprovalPayload,
} from "@/features/approvals/services/approvalsApi";
import { APPROVAL_STATUS_META } from "@/features/approvals/services/approvalsMock";
import { ApiClientError } from "@/lib/apiClient";

export function ApprovalDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [approval, setApproval] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isEditingPayload, setIsEditingPayload] = useState(false);
  const [payloadDraft, setPayloadDraft] = useState(null);
  const [isSavingPayload, setIsSavingPayload] = useState(false);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [actionAlert, setActionAlert] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchApprovalDetail(id, { simulateState, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setApproval(data);
        setPayloadDraft(data.payload);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat detail approval.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, simulateState, reloadTick]);

  const canAct =
    approval &&
    (approval.status === "pending" || approval.status === "approved");

  async function handleSavePayloadEdit(e) {
    e.preventDefault();
    if (!approval || !payloadDraft) return;
    setActionAlert(null);
    setIsSavingPayload(true);
    try {
      const updated = await updateApprovalPayload(approval.id, payloadDraft);
      setApproval(updated);
      setPayloadDraft(updated.payload);
      setIsEditingPayload(false);
      setActionAlert({
        tone: "warning",
        title: `Payload Diperbarui (Revisi #${updated.revision})`,
        message:
          "Persetujuan lama otomatis tidak berlaku. Tinjau ulang payload terbaru sebelum menyetujui eksekusi.",
      });
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Gagal menyimpan perubahan payload",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat memperbarui payload saat ini.",
      });
    } finally {
      setIsSavingPayload(false);
    }
  }

  async function handleConfirmExecute() {
    if (!approval || isExecuting) return;
    setActionAlert(null);
    setIsExecuting(true);
    // Explicitly show non-optimistic Executing state while backend confirms
    setApproval((prev) => (prev ? { ...prev, status: "executing" } : prev));
    try {
      const result = await approveAndExecuteApproval(approval.id, {
        simulateFail: simulateState === "fail_execute",
      });
      setApproval(result);
      setConfirmModalOpen(false);
      if (result.status === "succeeded") {
        setActionAlert({
          tone: "success",
          title: "Eksekusi Terkonfirmasi Backend (Succeeded)",
          message:
            "Balasan resmi berhasil dikirim ke Portal Brand dan tercatat aman di riwayat eksekusi.",
        });
      } else {
        setActionAlert({
          tone: "error",
          title: "Eksekusi Gagal (Failed)",
          message:
            "Backend melaporkan kegagalan saat mengirim aksi. Tidak ada pesan yang terkirim ke Brand.",
        });
      }
    } catch (error) {
      setConfirmModalOpen(false);
      setActionAlert({
        tone: "error",
        title: "Gagal menjalankan approval",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi konflik status atau kendala jaringan.",
      });
      setReloadTick((prev) => prev + 1);
    } finally {
      setIsExecuting(false);
    }
  }

  async function handleReject() {
    if (!approval || isRejecting) return;
    setActionAlert(null);
    setIsRejecting(true);
    try {
      const updated = await rejectApprovalAction(approval.id);
      setApproval(updated);
      setActionAlert({
        tone: "info",
        title: "Aksi Ditolak (Rejected)",
        message:
          "Permintaan aksi eksternal dibatalkan. Tidak ada pesan yang dikirim ke Brand.",
      });
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Gagal menolak aksi",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat menolak aksi saat ini.",
      });
    } finally {
      setIsRejecting(false);
    }
  }

  const statusMeta =
    APPROVAL_STATUS_META[approval?.status] || APPROVAL_STATUS_META.pending;

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Header aligned with Dashboard & Offer Detail */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/approvals"
                aria-label="Kembali ke Approval Queue"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate text-[18px] font-bold tracking-[-0.02em] text-fg-primary">
                {approval?.id || "Detail Approval"}
              </h1>
            </div>
            {approval && (
              <StatusBadge
                tone={statusMeta.tone}
                label={statusMeta.mobileLabel}
                className="shrink-0"
              />
            )}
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
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-[22px] xl:text-[25px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Detail Approval &amp; Pratinjau Payload (
                    {approval?.id || id})
                  </h1>
                  {approval && (
                    <StatusBadge
                      tone={statusMeta.tone}
                      label={statusMeta.label}
                    />
                  )}
                </div>
                <p className="mt-0.5 text-[13.5px] text-fg-muted">
                  Periksa isi payload utuh sebelum eksekusi eksternal. Mengubah
                  payload membatalkan persetujuan lama otomatis.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Button
                type="button"
                variant="white"
                size="sm"
                disabled={!canAct || isRejecting || isExecuting}
                isLoading={isRejecting}
                loadingText="Menolak..."
                onClick={handleReject}
                className="min-h-11 px-5 border-0 text-status-destructive hover:bg-red-50"
              >
                Tolak Aksi
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!canAct || isExecuting || isEditingPayload}
                onClick={() => setConfirmModalOpen(true)}
                className="min-h-11 px-5"
              >
                Setujui &amp; Kirim ke Backend
              </Button>
              <Link
                to="/creator/approvals"
                title="Approval Queue"
                aria-label="Approval Queue"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Gagal memuat detail approval"
              message={loadError}
            />
            <Button
              type="button"
              variant="white"
              size="sm"
              leftIcon={RefreshCw}
              onClick={() => {
                setIsLoading(true);
                setLoadError(null);
                setReloadTick((prev) => prev + 1);
              }}
              className="border-0"
            >
              Coba Lagi
            </Button>
          </div>
        ) : isLoading || !approval ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
            <div className="lg:col-span-7 h-96 rounded-3xl bg-bg-surface shadow-bento" />
            <div className="lg:col-span-5 h-96 rounded-3xl bg-blue-200/60" />
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-4 pb-8 lg:pb-0">
            {actionAlert && (
              <InlineAlert
                tone={actionAlert.tone}
                title={actionAlert.title}
                message={actionAlert.message}
              />
            )}

            {/* Amber Invalidation Banner when payload was revised */}
            {approval.payloadInvalidated && approval.invalidationNote && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-100/80 ring-1 ring-inset ring-amber-300/80 px-5 py-3.5 shadow-bento flex items-start gap-3"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-200/85 text-status-warning">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-fg-primary">
                    Payload Diubah: Persetujuan Lama Otomatis Tidak Berlaku
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-fg-secondary leading-5">
                    {approval.invalidationNote}
                  </p>
                </div>
              </div>
            )}

            {/* Split Bento (7 cols Payload Preview + 5 cols Impact & Security Blue Card) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Column (7 cols): Pratinjau Payload Lengkap */}
              <section
                aria-label="Pratinjau Payload Lengkap"
                className="lg:col-span-7 rounded-3xl bg-bg-surface p-5 lg:p-6 shadow-bento flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[17px] lg:text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
                    Pratinjau Payload Lengkap (Revisi #{approval.revision || 1})
                  </h2>

                  {canAct && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayloadDraft(approval.payload);
                        setIsEditingPayload((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/8 px-3.5 py-1.5 text-[12px] font-semibold text-brand-primary shadow-btn hover:bg-brand-primary/14 transition-colors cursor-pointer"
                    >
                      {isEditingPayload ? (
                        <>
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Batal Ubah</span>
                        </>
                      ) : (
                        <>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ubah Payload</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {isEditingPayload && payloadDraft ? (
                  <form
                    onSubmit={handleSavePayloadEdit}
                    className="flex-1 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3">
                          <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                            Tarif Diajukan (IDR)
                          </span>
                          <input
                            id="payload-price"
                            name="tarif_diajukan_idr"
                            type="number"
                            min={0}
                            max={1_000_000_000}
                            value={payloadDraft.tarif_diajukan_idr ?? 0}
                            onChange={(e) =>
                              setPayloadDraft((prev) => ({
                                ...prev,
                                tarif_diajukan_idr: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full bg-transparent text-[14px] font-bold text-fg-primary tabular-nums focus:outline-none"
                          />
                        </label>

                        <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3">
                          <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                            Usulan Jadwal (WIB)
                          </span>
                          <input
                            id="payload-schedule"
                            name="usulan_jadwal_wib"
                            type="text"
                            value={payloadDraft.usulan_jadwal_wib ?? ""}
                            onChange={(e) =>
                              setPayloadDraft((prev) => ({
                                ...prev,
                                usulan_jadwal_wib: e.target.value,
                              }))
                            }
                            className="w-full bg-transparent text-[14px] font-semibold text-fg-primary focus:outline-none"
                          />
                        </label>
                      </div>

                      <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3">
                        <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                          Lisensi Iklan
                        </span>
                        <input
                          id="payload-license"
                          name="lisensi_iklan"
                          type="text"
                          value={payloadDraft.lisensi_iklan ?? ""}
                          onChange={(e) =>
                            setPayloadDraft((prev) => ({
                              ...prev,
                              lisensi_iklan: e.target.value,
                            }))
                          }
                          className="w-full bg-transparent text-[14px] font-semibold text-fg-primary focus:outline-none"
                        />
                      </label>

                      <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3">
                        <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                          Pesan Balasan
                        </span>
                        <textarea
                          id="payload-message"
                          name="pesan_balasan"
                          rows={5}
                          value={payloadDraft.pesan_balasan ?? ""}
                          onChange={(e) =>
                            setPayloadDraft((prev) => ({
                              ...prev,
                              pesan_balasan: e.target.value,
                            }))
                          }
                          className="w-full bg-transparent text-[13.5px] text-fg-primary leading-relaxed focus:outline-none resize-y"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end gap-2.5">
                      <Button
                        type="button"
                        variant="white"
                        size="sm"
                        onClick={() => setIsEditingPayload(false)}
                        className="border-0"
                      >
                        Batal
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        leftIcon={Save}
                        isLoading={isSavingPayload}
                        loadingText="Menyimpan..."
                      >
                        Simpan Revisi Payload
                      </Button>
                    </div>
                  </form>
                ) : (
                  <pre className="flex-1 overflow-x-auto rounded-2xl bg-brand-primary/6 p-5 font-mono text-[13px] text-fg-primary leading-relaxed whitespace-pre-wrap wrap-break-word">
                    {JSON.stringify(approval.payload, null, 2)}
                  </pre>
                )}
              </section>

              {/* Right Column (5 cols): Blue Gradient Ringkasan Dampak & Keamanan */}
              <section
                aria-label="Ringkasan Dampak dan Keamanan"
                className="lg:col-span-5 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <h2 className="text-[19px] font-bold tracking-[-0.015em] text-white">
                    Ringkasan Dampak &amp; Keamanan
                  </h2>

                  {/* Target Eksternal */}
                  <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                    <p className="text-[11.5px] font-medium text-white/75">
                      Target Eksternal
                    </p>
                    <p className="text-[14.5px] font-bold text-white">
                      {approval.targetLabel}
                    </p>
                  </div>

                  {/* Isolasi Privasi Terverifikasi (Emerald Frosted) */}
                  <div className="rounded-2xl bg-emerald-400/20 ring-1 ring-inset ring-emerald-300/75 p-4 space-y-1">
                    <p className="text-[12px] font-bold text-emerald-100">
                      Isolasi Privasi Terverifikasi
                    </p>
                    <p className="text-[12.5px] text-emerald-50/95 leading-relaxed">
                      0 rate card pribadi, 0 harga minimum, dan 0 agent log
                      internal disertakan dalam payload ini.
                    </p>
                  </div>

                  {/* Status Non-Optimistik */}
                  <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                    <p className="text-[12px] font-bold text-white">
                      Status Non-Optimistik
                    </p>
                    <p className="text-[12.5px] text-white/85 leading-relaxed">
                      Setelah Anda klik Setujui, status berubah ke{" "}
                      <span className="font-bold text-white">Executing</span>{" "}
                      hingga backend mengonfirmasi{" "}
                      <span className="font-bold text-white">Succeeded</span>{" "}
                      atau <span className="font-bold text-white">Failed</span>.
                    </p>
                  </div>
                </div>

                {/* Mobile Action Buttons inside bottom of flow */}
                {canAct && (
                  <div className="flex lg:hidden flex-col gap-2.5 pt-2">
                    <Button
                      type="button"
                      variant="white"
                      fullWidth
                      disabled={isExecuting || isEditingPayload}
                      onClick={() => setConfirmModalOpen(true)}
                      className="border-0 text-brand-primary hover:bg-blue-50"
                    >
                      Setujui &amp; Kirim ke Backend
                    </Button>
                    <Button
                      type="button"
                      variant="subtle"
                      fullWidth
                      disabled={isRejecting || isExecuting}
                      isLoading={isRejecting}
                      loadingText="Menolak..."
                      onClick={handleReject}
                      className="bg-white/15 text-white hover:bg-white/25"
                    >
                      Tolak Aksi
                    </Button>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      <ApprovalConfirmModal
        isOpen={confirmModalOpen}
        approval={approval}
        isSubmitting={isExecuting}
        onCancel={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmExecute}
      />
    </CreatorWorkspaceLayout>
  );
}
