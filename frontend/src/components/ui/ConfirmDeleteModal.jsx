import { useEffect } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Layered Scrim Destructive Confirmation Modal (#0B122075 scrim, radius: 28px, left-wash red).
 */
export function ConfirmDeleteModal({
  isOpen,
  title = "Hapus Tawaran?",
  description = "Data tawaran, ekstraksi, dan draf yang belum dikirim akan dihapus dari akun Anda. Tindakan ini tidak dapat dibatalkan.",
  confirmLabel = "Ya, Hapus Permanen",
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(e) {
      if (e.key === "Escape" && !isDeleting) {
        onCancel?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-scrim p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!isDeleting) onCancel?.();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-[28px] border border-red-200/80 bg-gradient-to-r from-red-50/90 via-white to-white p-6 sm:p-7 shadow-obsidian space-y-5"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-status-destructive">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </span>

          <div className="space-y-1.5 min-w-0">
            <h2
              id="confirm-delete-title"
              className="text-[19px] font-bold tracking-[-0.015em] text-fg-primary leading-snug"
            >
              {title}
            </h2>
            <p className="text-[13.5px] text-fg-secondary leading-5">
              {description}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="white"
            size="sm"
            disabled={isDeleting}
            onClick={onCancel}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[42px]"
          >
            Batal
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            isLoading={isDeleting}
            loadingText="Menghapus..."
            onClick={onConfirm}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[42px]"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
