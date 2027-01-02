import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectCard } from "@/components/ui/SelectCard";

const INPUT_BASE =
  "h-10 w-full rounded-xl bg-brand-primary/6 px-3.5 text-[13.5px] font-medium text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition";

/**
 * Clean, aligned Create / Edit Reminder Modal.
 */
export function ReminderFormModal({
  isOpen,
  initialReminder = null,
  onCancel,
  onSave,
}) {
  const [title, setTitle] = useState(initialReminder?.title || "");
  const [date, setDate] = useState(initialReminder?.date || "2026-12-24");
  const [time, setTime] = useState(initialReminder?.time || "10:00");
  const [dealCode, setDealCode] = useState(
    initialReminder?.dealCode || "GlowNusa Skincare",
  );
  const [status, setStatus] = useState(initialReminder?.status || "scheduled");

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialReminder?.id || null,
      title: title.trim(),
      date,
      time,
      dealCode: dealCode.trim() || "Pribadi",
      status,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-scrim p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[480px] rounded-3xl bg-white p-6 sm:p-7 shadow-bento space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border-default/60 pb-4">
          <div className="min-w-0">
            <h2
              id="reminder-modal-title"
              className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary leading-snug"
            >
              {initialReminder ? "Ubah Pengingat" : "Buat Pengingat Baru"}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              Dicatat dalam Waktu Indonesia Barat (WIB).
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup jendela pengingat"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-fg-secondary shadow-btn hover:text-fg-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reminder-title"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Judul Pengingat
            </label>
            <input
              id="reminder-title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Mis. Follow-up Respons GlowNusa Skincare"
              className={INPUT_BASE}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="reminder-date"
                className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
              >
                Tanggal
              </label>
              <input
                id="reminder-date"
                name="date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${INPUT_BASE} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="reminder-time"
                className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
              >
                Jam (WIB)
              </label>
              <input
                id="reminder-time"
                name="time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={`${INPUT_BASE} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reminder-deal-code"
              className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
            >
              Brand atau Kerja Sama Terkait
            </label>
            <input
              id="reminder-deal-code"
              name="dealCode"
              type="text"
              value={dealCode}
              onChange={(e) => setDealCode(e.target.value)}
              placeholder="Mis. GlowNusa Skincare"
              className={INPUT_BASE}
            />
          </div>

          {initialReminder && (
            <div>
              <label
                htmlFor="reminder-status"
                className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
              >
                Status
              </label>
              <SelectCard
                id="reminder-status"
                name="status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "scheduled", label: "Terjadwal" },
                  { value: "waiting_publish", label: "Menunggu Tayang" },
                  { value: "done", label: "Selesai" },
                ]}
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-border-default/60 pt-4">
            <Button
              type="button"
              variant="white"
              size="sm"
              onClick={onCancel}
              className="border-0 min-h-10 px-5"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="min-h-10 px-5"
            >
              Simpan Pengingat
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
