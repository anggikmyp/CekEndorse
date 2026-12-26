/**
 * Desktop White Bento Card: Kapasitas Slot Konten with Horizontal Pill Progress Bar.
 */
export function SlotCapacityCard({ activeSlots = 0, maxSlots = 8 }) {
  const safeMax = Math.max(maxSlots, 1);
  const percent = Math.min(100, Math.round((activeSlots / safeMax) * 100));

  return (
    <section
      aria-label="Kapasitas Slot Konten"
      className="rounded-[24px] border border-border-default/80 bg-bg-surface p-6 shadow-bento space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
          Kapasitas Slot Konten
        </h2>
        <div className="text-right shrink-0">
          <p className="text-[22px] font-bold tracking-[-0.02em] text-fg-primary tabular-nums leading-none">
            {percent}%
          </p>
          <p className="mt-1 text-[11.5px] text-fg-muted">Terjadwal</p>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex justify-end pr-6">
          <span className="rounded-full bg-brand-primary px-3 py-1 text-[11.5px] font-semibold text-white shadow-blue-cta tabular-nums">
            {activeSlots} / {safeMax} slot aktif
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            style={{ width: `${percent}%` }}
            className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#5492FF_100%)] transition-all duration-500"
          />
        </div>

        <div className="flex items-center justify-between text-[12px] font-medium text-fg-secondary tabular-nums">
          <span>0 slot</span>
          <span>Maks {safeMax} slot / bln</span>
        </div>
      </div>
    </section>
  );
}
