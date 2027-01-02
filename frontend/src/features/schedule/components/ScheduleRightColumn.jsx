import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

const INPUT_BASE =
  "h-10 w-full rounded-xl bg-brand-primary/6 px-3 text-[13px] font-medium text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition";

/**
 * Right Column (5 cols Desktop) & Bottom Stack (Mobile) for Schedule Page:
 * 1. Collapsible Add Schedule Form (consistent h-10 inputs with id/name)
 * 2. Clean Conflict / Safe Status Card (zero nested icon boxes)
 * 3. Hairlined Free-Date Suggestions Card ("Pilihan Tanggal Kosong")
 */
export function ScheduleRightColumn({
  conflicts = [],
  alternatives = [],
  proposedSlotId = null,
  onProposeSlot,
  addSlotOpen = false,
  onCloseAddSlot,
  onCreateSlot,
  isCreatingSlot = false,
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2026-12-28");
  const [time, setTime] = useState("19:00");
  const [eventType, setEventType] = useState("publish");

  const primaryConflict = conflicts[0] || null;
  const recommendedAlt = alternatives[0] || null;

  async function handleSubmitSlot(e) {
    e.preventDefault();
    if (!title.trim() || !date) return;
    await onCreateSlot({ title, date, time, eventType });
    setTitle("");
    onCloseAddSlot?.();
  }

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Collapsible Add Schedule Form */}
      {addSlotOpen && (
        <section
          aria-label="Tambah Jadwal Baru"
          className="rounded-3xl bg-white p-5 sm:p-6 shadow-bento space-y-4"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border-default/60 pb-3.5">
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
                Tambah Jadwal Baru
              </h2>
              <p className="mt-0.5 text-[12px] text-fg-muted">
                Catat jadwal tayang atau tenggat agar kalender Anda selalu
                terbarui.
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseAddSlot}
              aria-label="Tutup form tambah jadwal"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-fg-secondary shadow-btn transition-colors hover:text-fg-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitSlot} className="space-y-4">
            <div>
              <label
                htmlFor="schedule-slot-title"
                className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
              >
                Nama Brand atau Kegiatan
              </label>
              <input
                id="schedule-slot-title"
                name="slotTitle"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. NusaWear Studio — Video TikTok"
                className={INPUT_BASE}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="schedule-slot-date"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Tanggal
                </label>
                <input
                  id="schedule-slot-date"
                  name="slotDate"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${INPUT_BASE} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="schedule-slot-time"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Jam (WIB)
                </label>
                <input
                  id="schedule-slot-time"
                  name="slotTime"
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${INPUT_BASE} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary">
                Jenis Jadwal
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "publish", label: "Tayang" },
                  { id: "deadline", label: "Tenggat" },
                  { id: "reminder", label: "Pengingat" },
                ].map((opt) => {
                  const isActive = eventType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setEventType(opt.id)}
                      className={`h-9 rounded-full text-[12.5px] font-semibold shadow-btn transition-colors duration-200 ${
                        isActive
                          ? "bg-brand-primary text-white"
                          : "bg-white text-fg-secondary hover:text-brand-primary"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border-default/60 pt-3.5">
              <Button
                type="button"
                variant="white"
                size="sm"
                onClick={onCloseAddSlot}
                className="border-0"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={Plus}
                isLoading={isCreatingSlot}
                loadingText="Menyimpan..."
              >
                Simpan Jadwal
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Top Card: Conflict Alert (Warm Amber) or Safe State (Emerald) */}
      {primaryConflict ? (
        <section
          aria-label="Peringatan Bentrok Jadwal"
          className="rounded-3xl bg-amber-100/80 ring-1 ring-inset ring-amber-300/80 p-5 shadow-bento flex items-start gap-3"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-status-warning"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-fg-primary leading-snug">
              Jadwal Bentrok: {primaryConflict.dateLabel}
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-relaxed">
              {primaryConflict.summary}
            </p>
          </div>
        </section>
      ) : (
        <section
          aria-label="Status Jadwal Aman"
          className="rounded-3xl bg-emerald-100/75 ring-1 ring-inset ring-emerald-300/80 p-5 shadow-bento flex items-start gap-3"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-fg-primary leading-snug">
              Jadwal Bulan Ini Aman
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-relaxed">
              Semua jadwal tayang Anda bulan ini tertata rapi tanpa ada tanggal
              yang bertabrakan.
            </p>
          </div>
        </section>
      )}

      {/* Mobile Primary Quick CTA */}
      {recommendedAlt && (
        <div className="lg:hidden">
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => onProposeSlot?.(recommendedAlt)}
          >
            {proposedSlotId === recommendedAlt.id
              ? `Terpilih: ${recommendedAlt.shortLabel}`
              : `Pilih ${recommendedAlt.shortLabel}`}
          </Button>
        </div>
      )}

      {/* Bottom Card: Pilihan Tanggal Kosong (Clean Hairlined List) */}
      <section
        aria-label="Pilihan Tanggal Kosong"
        className="flex-1 rounded-3xl bg-white p-5 lg:p-6 shadow-bento flex flex-col"
      >
        <div className="border-b border-border-default/60 pb-4">
          <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-fg-primary">
            Pilihan Tanggal Kosong
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            Pilih tanggal kosong yang ingin Anda usulkan ke brand lewat draf
            balasan.
          </p>
        </div>

        <div className="divide-y divide-border-default/60">
          {alternatives.map((alt) => {
            const isProposed = proposedSlotId === alt.id;

            return (
              <div
                key={alt.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 py-4 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-fg-primary tabular-nums">
                    {alt.dateLabel}
                  </p>
                  <p className="mt-0.5 text-[12.5px] font-medium text-status-success">
                    {alt.reason}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onProposeSlot?.(alt)}
                  className={`shrink-0 inline-flex min-w-[126px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 ${
                    isProposed
                      ? "bg-brand-primary text-white hover:bg-brand-primary/90"
                      : "bg-white text-fg-primary hover:text-brand-primary"
                  }`}
                >
                  {isProposed && (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isProposed ? "Terpilih" : "Pilih Tanggal"}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
