import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Pencil,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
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
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";
import { ApiClientError } from "@/lib/apiClient";

const FRIENDLY_STATUS_LABELS = {
  pending: "Menunggu",
  approved: "Disetujui",
  executing: "Diproses",
  succeeded: "Berhasil",
  rejected: "Ditolak",
  failed: "Gagal",
  expired: "Kedaluwarsa",
};

const INPUT_BASE =
  "h-10 w-full rounded-xl bg-brand-primary/6 px-3.5 text-[13.5px] text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition";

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
            : "Gagal memuat detail persetujuan.",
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
        title: `Isi Balasan Diperbarui (Revisi ke-${updated.revision})`,
        message:
          "Persetujuan sebelumnya otomatis dibatalkan. Periksa kembali isi terbaru sebelum menyetujui pengiriman.",
      });
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Gagal menyimpan perubahan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat menyimpan perubahan saat ini.",
      });
    } finally {
      setIsSavingPayload(false);
    }
  }

  async function handleConfirmExecute() {
    if (!approval || isExecuting) return;
    setActionAlert(null);
    setIsExecuting(true);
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
          title: "Balasan Berhasil Terkirim",
          message:
            "Balasan resmi Anda sudah terkirim ke brand dan tercatat di riwayat.",
        });
      } else {
        setActionAlert({
          tone: "error",
          title: "Pengiriman Gagal",
          message:
            "Terjadi kendala saat mengirim balasan. Tidak ada pesan yang terkirim ke brand.",
        });
      }
    } catch (error) {
      setConfirmModalOpen(false);
      setActionAlert({
        tone: "error",
        title: "Gagal mengirim balasan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kendala jaringan. Silakan coba lagi.",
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
        title: "Balasan Dibatalkan",
        message:
          "Permintaan pengiriman ini ditolak. Tidak ada pesan yang dikirim ke brand.",
      });
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Gagal membatalkan balasan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat membatalkan saat ini.",
      });
    } finally {
      setIsRejecting(false);
    }
  }

  const statusMeta =
    APPROVAL_STATUS_META[approval?.status] || APPROVAL_STATUS_META.pending;
  const friendlyStatusLabel =
    FRIENDLY_STATUS_LABELS[approval?.status] || statusMeta.label;
  const payload = approval?.payload || {};

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/approvals"
                aria-label="Kembali ke Daftar Persetujuan"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Tinjau Balasan
              </h1>
            </div>
            {approval && (
              <StatusBadge
                tone={statusMeta.tone}
                label={friendlyStatusLabel}
                className="shrink-0"
              />
            )}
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
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Tinjau &amp; Setujui Balasan
                  </h1>
                  {approval && (
                    <StatusBadge
                      tone={statusMeta.tone}
                      label={friendlyStatusLabel}
                    />
                  )}
                </div>
                <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                  Periksa kembali rincian dan isi pesan sebelum dikirim ke
                  brand. Jika diubah, Anda perlu menyetujuinya ulang.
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
                Tolak
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!canAct || isExecuting || isEditingPayload}
                onClick={() => setConfirmModalOpen(true)}
                className="min-h-11 px-5"
              >
                Setujui &amp; Kirim
              </Button>
              <Link
                to="/creator/approvals"
                title="Daftar Persetujuan"
                aria-label="Daftar Persetujuan"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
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

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Detail persetujuan belum dapat dimuat"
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

            {/* Amber Invalidation Banner when draft was revised */}
            {approval.payloadInvalidated && approval.invalidationNote && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-100/80 ring-1 ring-inset ring-amber-300/80 px-5 py-3.5 shadow-bento flex items-start gap-3"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-warning"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-fg-primary">
                    Isi Balasan Berubah — Perlu Persetujuan Ulang
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-fg-secondary leading-5">
                    Karena rincian balasan baru saja diubah, persetujuan
                    sebelumnya otomatis dibatalkan agar Anda bisa meninjau ulang
                    sebelum mengirim.
                  </p>
                </div>
              </div>
            )}

            {/* Main White Bento Wrapper matching Creator Workspace */}
            <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Column (7 cols): Human-Readable Message & Terms Preview */}
                <section
                  aria-label="Pratinjau Balasan"
                  className="lg:col-span-7 rounded-3xl bg-white p-5 lg:p-6 shadow-bento flex flex-col justify-between gap-5"
                >
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default/60 pb-4">
                      <div>
                        <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-fg-primary">
                          Pratinjau Balasan
                        </h2>
                        <p className="mt-0.5 text-[12.5px] text-fg-muted">
                          Revisi ke-{approval.revision || 1} · Pastikan semua
                          rincian sudah sesuai keinginan Anda.
                        </p>
                      </div>

                      {canAct && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayloadDraft(approval.payload);
                            setIsEditingPayload((prev) => !prev);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-brand-primary bg-white px-3.5 py-1.5 text-[12px] font-semibold text-brand-primary shadow-btn transition-colors duration-200 hover:bg-brand-primary/8"
                        >
                          {isEditingPayload ? (
                            <>
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Batal Ubah</span>
                            </>
                          ) : (
                            <>
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Ubah Isi Balasan</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {isEditingPayload && payloadDraft ? (
                      <form
                        onSubmit={handleSavePayloadEdit}
                        className="flex flex-col gap-4"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="payload-price"
                              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                            >
                              Harga yang Diajukan (Rp)
                            </label>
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
                                  tarif_diajukan_idr:
                                    Number(e.target.value) || 0,
                                }))
                              }
                              className={`${INPUT_BASE} font-semibold tabular-nums`}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="payload-schedule"
                              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                            >
                              Usulan Jadwal Tayang
                            </label>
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
                              className={INPUT_BASE}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="payload-license"
                            className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                          >
                            Hak Pakai Konten
                          </label>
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
                            className={INPUT_BASE}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="payload-message"
                            className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                          >
                            Isi Pesan ke Brand
                          </label>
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
                            className="w-full resize-y rounded-xl bg-brand-primary/6 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-fg-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition"
                          />
                        </div>

                        <div className="flex justify-end gap-2.5 pt-1">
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
                            Simpan Perubahan
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <>
                        {/* Clean 3-Column Summary Strip (Zero Raw JSON) */}
                        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-b border-border-default/60 pb-4">
                          <div>
                            <dt className="text-[12px] text-fg-muted">
                              Harga yang Diajukan
                            </dt>
                            <dd className="mt-1 text-[16px] font-bold text-brand-primary tabular-nums">
                              {payload.tarif_diajukan_idr
                                ? formatRupiah(payload.tarif_diajukan_idr)
                                : "Sesuai kesepakatan"}
                            </dd>
                          </div>

                          <div>
                            <dt className="text-[12px] text-fg-muted">
                              Usulan Jadwal Tayang
                            </dt>
                            <dd className="mt-1 text-[14px] font-bold text-fg-primary">
                              {payload.usulan_jadwal_wib || "Belum ditentukan"}
                            </dd>
                          </div>

                          <div>
                            <dt className="text-[12px] text-fg-muted">
                              Hak Pakai Konten
                            </dt>
                            <dd className="mt-1 text-[14px] font-bold text-fg-primary">
                              {payload.lisensi_iklan || "Sesuai pesan"}
                            </dd>
                          </div>
                        </dl>

                        {/* Readable Message Preview */}
                        <div>
                          <p className="text-[12.5px] font-semibold text-fg-secondary mb-2">
                            Isi Pesan yang Akan Dikirim ke Brand
                          </p>
                          <div className="rounded-2xl bg-brand-primary/6 p-4.5 text-[14px] leading-relaxed text-fg-primary whitespace-pre-wrap">
                            {payload.pesan_balasan ||
                              "Tidak ada teks pesan tambahan."}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </section>

                {/* Right Column (5 cols): Clean Hairlined Blue Security Summary */}
                <section
                  aria-label="Ringkasan Pengiriman dan Keamanan"
                  className="lg:col-span-5 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento flex flex-col justify-between gap-5"
                >
                  <div>
                    <h2 className="text-[17px] font-bold tracking-[-0.015em] text-white">
                      Yang Perlu Anda Ketahui
                    </h2>
                    <p className="mt-1 text-[12.5px] text-white/85">
                      CekEndorse hanya mengirim pesan setelah Anda menekan
                      tombol setuju.
                    </p>

                    <ul className="mt-5 divide-y divide-white/15 border-t border-white/15">
                      <li className="flex items-start gap-3 py-4">
                        <Send
                          className="mt-0.5 h-4 w-4 shrink-0 text-white/90"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-white/80">
                            Penerima Balasan
                          </p>
                          <p className="mt-0.5 text-[14.5px] font-bold text-white">
                            {approval.targetLabel}
                          </p>
                        </div>
                      </li>

                      <li className="flex items-start gap-3 py-4">
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-white">
                            Data Pribadi Tetap Aman
                          </p>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-white/88">
                            Daftar harga pribadi, batas harga terendah, dan
                            riwayat internal Anda tidak ikut dikirim ke brand.
                          </p>
                        </div>
                      </li>

                      <li className="flex items-start gap-3 py-4 pb-0">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-white/90"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-white">
                            Status Pengiriman Nyata
                          </p>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-white/88">
                            Setelah Anda klik Setujui &amp; Kirim, status akan
                            menjadi <strong className="text-white">Diproses</strong>{" "}
                            sampai sistem memastikan pesan benar-benar{" "}
                            <strong className="text-white">Berhasil</strong> atau{" "}
                            <strong className="text-white">Gagal</strong>.
                          </p>
                        </div>
                      </li>
                    </ul>
                  </div>

                  {/* Mobile Action Buttons */}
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
                        Setujui &amp; Kirim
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
                        Tolak
                      </Button>
                    </div>
                  )}
                </section>
              </div>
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
