import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Right Column (5 cols Desktop) & Bottom Stack (Mobile) for Schedule Page:
 * 1. Top Conflict Alert Card (warm amber tint, or emerald when no conflicts)
 * 2. Bottom White Bento Card: "Alternatif Tanggal dari Backend" with "Usulkan Tanggal" buttons
 * 3. Collapsible quick form when "+ Tambah Slot Jadwal" is toggled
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
    <div className="flex flex-col gap-4 h-full">
      {/* Collapsible Add Slot Form (when "+ Tambah Slot Jadwal" clicked) */}
      {addSlotOpen && (
        <section
          aria-label="Tambah Slot Jadwal Baru"
          className="rounded-3xl bg-bg-surface p-5 shadow-bento space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-fg-primary">
              Tambah Slot Jadwal (WIB)
            </h2>
            <button
              type="button"
              onClick={onCloseAddSlot}
              aria-label="Tutup form tambah slot"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/6 text-fg-secondary hover:bg-brand-primary/12 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitSlot} className="space-y-3">
            <label className="block rounded-2xl bg-brand-primary/6 px-3.5 py-2.5">
              <span className="block text-[11px] font-medium text-fg-muted mb-0.5">
                Nama Brand / Kegiatan
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: NusaWear Studio (1 TikTok)"
                className="w-full bg-transparent text-[13.5px] font-semibold text-fg-primary placeholder:text-fg-muted/70 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block rounded-2xl bg-brand-primary/6 px-3 py-2">
                <span className="block text-[11px] font-medium text-fg-muted mb-0.5">
                  Tanggal
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-transparent text-[12.5px] font-semibold text-fg-primary focus:outline-none"
                />
              </label>

              <label className="block rounded-2xl bg-brand-primary/6 px-3 py-2">
                <span className="block text-[11px] font-medium text-fg-muted mb-0.5">
                  Jam (WIB)
                </span>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-transparent text-[12.5px] font-semibold text-fg-primary focus:outline-none"
                />
              </label>

              <label className="block rounded-2xl bg-brand-primary/6 px-3 py-2">
                <span className="block text-[11px] font-medium text-fg-muted mb-0.5">
                  Jenis
                </span>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full bg-transparent text-[12.5px] font-semibold text-fg-primary focus:outline-none cursor-pointer"
                >
                  <option value="publish">Tayang</option>
                  <option value="deadline">Tenggat</option>
                  <option value="reminder">Pengingat</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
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
                Simpan Slot
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Top Card: Conflict Alert (Warm Amber) or Safe State (Emerald) */}
      {primaryConflict ? (
        <section
          aria-label="Peringatan Bentrok Jadwal"
          className="rounded-3xl bg-amber-100/80 ring-1 ring-inset ring-amber-300/80 p-5 shadow-bento flex items-start gap-3.5"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/85 text-status-warning">
            <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-bold text-fg-primary leading-snug">
              Bentrok Jadwal: {primaryConflict.dateLabel}
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-5">
              {primaryConflict.summary}
            </p>
          </div>
        </section>
      ) : (
        <section
          aria-label="Status Jadwal Aman"
          className="rounded-3xl bg-emerald-100/75 ring-1 ring-inset ring-emerald-300/80 p-5 shadow-bento flex items-start gap-3.5"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-200/85 text-status-success">
            <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-bold text-fg-primary leading-snug">
              Tidak Ada Bentrok Jadwal (WIB)
            </h2>
            <p className="mt-1 text-[13px] text-fg-secondary leading-5">
              Seluruh slot tayang bulan ini tersebar aman tanpa tabrakan tanggal.
            </p>
          </div>
        </section>
      )}

      {/* Mobile Primary Quick CTA matching Mobile PNG */}
      {recommendedAlt && (
        <div className="lg:hidden">
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => onProposeSlot?.(recommendedAlt)}
          >
            {proposedSlotId === recommendedAlt.id
              ? `Diusulkan: ${recommendedAlt.shortLabel}`
              : `Usulkan ${recommendedAlt.shortLabel}`}
          </Button>
        </div>
      )}

      {/* Bottom Card: Alternatif Tanggal dari Backend */}
      <section
        aria-label="Alternatif Tanggal dari Backend"
        className="flex-1 rounded-3xl bg-bg-surface p-5 lg:p-6 shadow-bento flex flex-col gap-4"
      >
        <div>
          <h2 className="text-[17px] lg:text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
            Alternatif Tanggal dari Backend
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            Pilih salah satu slot kosong (WIB) untuk diusulkan ke Brand melalui
            draf balasan:
          </p>
        </div>

        <div className="space-y-3">
          {alternatives.map((alt, idx) => {
            const isProposed = proposedSlotId === alt.id;
            const isPrimaryStyle = isProposed || idx === 0;

            return (
              <div
                key={alt.id}
                className={`rounded-2xl px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                  isProposed
                    ? "bg-brand-primary/10 ring-1 ring-inset ring-brand-primary/35"
                    : "bg-brand-primary/6"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-fg-primary tabular-nums">
                    {alt.dateLabel}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-status-success">
                    {alt.reason}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onProposeSlot?.(alt)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold shadow-btn transition-colors cursor-pointer ${
                    isPrimaryStyle
                      ? "bg-brand-primary text-white hover:bg-blue-700"
                      : "bg-bg-surface text-fg-primary hover:bg-blue-50/70 hover:text-brand-primary"
                  }`}
                >
                  {isProposed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{isProposed ? "Diusulkan" : "Usulkan Tanggal"}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
