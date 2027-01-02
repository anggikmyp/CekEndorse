import { useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Create / Edit Deal Reminder Modal matching reference PNG:
 * - Layered scrim (#0B122075) + rounded-[28px] white Bento card
 * - Judul Pengingat, Tanggal & Jam (WIB), Deal Terkait, and Status (when editing)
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
    initialReminder?.dealCode || "DL-2026-042 (GlowNusa)",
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
      dealCode: dealCode.trim() || "Internal",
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
      <div className="w-full max-w-[500px] rounded-[28px] bg-bg-surface p-6 sm:p-7 shadow-bento space-y-5">
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-primary/8 text-brand-primary">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="reminder-modal-title"
              className="text-[18.5px] font-bold tracking-[-0.015em] text-fg-primary leading-snug"
            >
              Buat / Ubah Pengingat Deal
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              Semua jadwal dicatat dalam zona waktu WIB (Asia/Jakarta, UTC+7).
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
            <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
              Judul Pengingat
            </span>
            <input
              id="reminder-title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Follow-up Respons Brand · GlowNusa Skincare"
              className="w-full bg-transparent text-[14px] font-bold text-fg-primary placeholder:text-fg-muted/70 placeholder:font-normal focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-brand-primary/6 px-4 py-3 space-y-1">
              <span className="block text-[11.5px] font-medium text-fg-muted">
                Tanggal &amp; Jam (WIB)
              </span>
              <div className="flex items-center gap-2">
                <input
                  id="reminder-date"
                  name="date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  aria-label="Tanggal Pengingat"
                  className="min-w-0 flex-1 bg-transparent text-[13px] font-bold text-fg-primary tabular-nums focus:outline-none"
                />
                <input
                  id="reminder-time"
                  name="time"
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  aria-label="Jam Pengingat WIB"
                  className="w-16 bg-transparent text-[13px] font-bold text-fg-primary tabular-nums focus:outline-none"
                />
              </div>
            </div>

            <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3 focus-within:bg-bg-surface focus-within:ring-2 focus-within:ring-brand-primary/25">
              <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                Deal Terkait
              </span>
              <input
                id="reminder-deal-code"
                name="dealCode"
                type="text"
                value={dealCode}
                onChange={(e) => setDealCode(e.target.value)}
                placeholder="DL-2026-042 (GlowNusa)"
                className="w-full bg-transparent text-[13.5px] font-bold text-fg-primary placeholder:text-fg-muted/70 placeholder:font-normal focus:outline-none"
              />
            </label>
          </div>

          {initialReminder && (
            <label className="block rounded-2xl bg-brand-primary/6 px-4 py-3">
              <span className="block text-[11.5px] font-medium text-fg-muted mb-1">
                Status Pengingat
              </span>
              <select
                id="reminder-status"
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-transparent text-[13.5px] font-bold text-fg-primary focus:outline-none cursor-pointer"
              >
                <option value="scheduled">Terjadwal</option>
                <option value="waiting_publish">Menunggu Tayang</option>
                <option value="done">Selesai</option>
              </select>
            </label>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="white"
              size="sm"
              onClick={onCancel}
              className="border-0 min-h-11 px-5"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="min-h-11 px-6"
            >
              Simpan Pengingat
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
