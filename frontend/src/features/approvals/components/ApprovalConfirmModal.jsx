import { useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";

/**
 * High-impact External Action Confirmation Modal (Approval Gate):
 * - Layered scrim (#0B122075) + rounded-[28px] warm-tinted Bento card matching reference PNG
 * - Displays locked payload summary and explicitly reminds user of non-optimistic Executing state
 */
export function ApprovalConfirmModal({
  isOpen,
  approval,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen || !approval) return null;

  const payload = approval.payload || {};
  const priceLabel = payload.tarif_diajukan_idr
    ? formatRupiah(payload.tarif_diajukan_idr)
    : "Sesuai payload";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="approval-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-scrim p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onCancel();
      }}
    >
      <div className="w-full max-w-[520px] rounded-[28px] bg-linear-to-b from-amber-50/95 via-bg-surface to-bg-surface p-6 sm:p-7 shadow-bento space-y-5">
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-status-warning">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="approval-confirm-title"
              className="text-[19px] font-bold tracking-[-0.015em] text-fg-primary leading-snug"
            >
              Konfirmasi Aksi Eksternal (Approval Gate)
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-5">
              Aksi ini akan mengirim balasan resmi ke{" "}
              <span className="font-semibold text-fg-primary">
                {approval.targetLabel}
              </span>
              .
            </p>
          </div>
        </div>

        {/* Locked Payload Summary */}
        <div className="rounded-2xl bg-brand-primary/6 p-4 space-y-2">
          <p className="text-[12.5px] font-bold text-fg-primary">
            Ringkasan Payload Terkunci (Revisi #{approval.revision || 1}):
          </p>
          <ul className="space-y-1.5 text-[12.5px] text-fg-secondary list-disc list-inside leading-5">
            <li>Penerima: {payload.tujuan || approval.targetLabel}</li>
            <li>
              Penawaran balik: {priceLabel}
              {payload.lisensi_iklan ? ` · ${payload.lisensi_iklan}` : ""}
              {payload.usulan_jadwal_wib
                ? ` · Jadwal ${payload.usulan_jadwal_wib}`
                : ""}
            </li>
            <li>
              Status setelah klik:{" "}
              <span className="font-semibold text-fg-primary">Executing</span>{" "}
              (menunggu konfirmasi server, bukan langsung terkirim)
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-3 pt-1">
          <Button
            type="button"
            variant="white"
            size="sm"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full sm:w-auto border-0 min-h-11 px-5"
          >
            Batal &amp; Kembali Tinjau
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            loadingText="Menjalankan..."
            onClick={onConfirm}
            className="w-full sm:w-auto min-h-11 px-5"
          >
            Ya, Jalankan Aksi Eksternal
          </Button>
        </div>
      </div>
    </div>
  );
}
