import { useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";

/**
 * Clean, User-Friendly Confirmation Modal before sending external reply.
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
    : "Sesuai kesepakatan";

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
      <div className="w-full max-w-[500px] rounded-3xl bg-white p-6 sm:p-7 shadow-bento space-y-5">
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="approval-confirm-title"
              className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary leading-snug"
            >
              Kirim Balasan Ini Sekarang?
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-relaxed">
              Balasan resmi akan dikirimkan ke{" "}
              <strong className="font-semibold text-fg-primary">
                {approval.targetLabel}
              </strong>
              .
            </p>
          </div>
        </div>

        {/* Clean Hairlined Summary */}
        <dl className="divide-y divide-border-default/60 border-y border-border-default/60 text-[13px]">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-fg-secondary">Penerima</dt>
            <dd className="font-semibold text-fg-primary text-right">
              {payload.tujuan || approval.targetLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-fg-secondary">Harga Diajukan</dt>
            <dd className="font-bold text-brand-primary tabular-nums text-right">
              {priceLabel}
            </dd>
          </div>
          {payload.usulan_jadwal_wib && (
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-fg-secondary">Usulan Jadwal</dt>
              <dd className="font-semibold text-fg-primary text-right">
                {payload.usulan_jadwal_wib}
              </dd>
            </div>
          )}
          <div className="py-3 text-[12.5px] leading-relaxed text-fg-secondary">
            Setelah dikirim, status berubah menjadi{" "}
            <strong className="font-semibold text-fg-primary">Diproses</strong>{" "}
            sampai sistem memastikan pesan benar-benar terkirim.
          </div>
        </dl>

        {/* Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="white"
            size="sm"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full sm:w-auto border-0 min-h-11 px-5"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            loadingText="Mengirim..."
            onClick={onConfirm}
            className="w-full sm:w-auto min-h-11 px-5"
          >
            Ya, Setujui &amp; Kirim
          </Button>
        </div>
      </div>
    </div>
  );
}
