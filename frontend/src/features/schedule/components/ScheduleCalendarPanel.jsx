const WEEKDAYS = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];

function getDateCircleClasses(item, isSelected) {
  if (item.type === "conflict") {
    return isSelected
      ? "bg-amber-400/40 text-white font-bold ring-2 ring-amber-200 scale-105 shadow-btn"
      : "bg-amber-400/25 text-amber-100 font-bold ring-2 ring-amber-300";
  }
  if (item.type === "today") {
    return "bg-white text-brand-primary font-bold shadow-btn";
  }
  if (isSelected) {
    return "bg-white/35 text-white font-bold ring-2 ring-white scale-105 shadow-btn";
  }
  if (item.type === "alternative") {
    return "bg-emerald-400/30 text-white font-semibold ring-1 ring-emerald-300/80";
  }
  if (item.type === "done") {
    return "bg-teal-400/30 text-white font-semibold";
  }
  if (item.type === "scheduled") {
    return "bg-white/22 text-white font-semibold";
  }
  return item.isNextMonth
    ? "text-white/50 hover:bg-white/10"
    : "text-white/90 hover:bg-white/15";
}

/**
 * Left Column (7 cols Desktop) & Top Strip (Mobile) — Blue Gradient Calendar Card:
 * Matches reference PNG:
 * - Header: "Kalender Tayang · Desember 2026" + "WIB (UTC+7)" pill
 * - Frosted weekday bar (SEN..MIN) + circular date indicators
 * - Slot Terjadwal Desember (WIB) translucent rows (amber highlight on conflict)
 * - Legend footer
 */
export function ScheduleCalendarPanel({
  schedule,
  selectedDay,
  onSelectDay,
}) {
  const {
    monthLabel = "Kalender Tayang · Desember 2026",
    mobileMonthLabel = "Desember 2026 · 1 Bentrok",
    timezoneLabel = "WIB (UTC+7)",
    gridDays = [],
    slotRows = [],
    mobileStrip = [],
  } = schedule || {};

  return (
    <section
      aria-label="Kalender Tayang WIB"
      className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 lg:p-6 text-white shadow-bento flex flex-col justify-between h-full gap-5"
    >
      {/* Mobile Compact 5-Day Strip */}
      <div className="lg:hidden space-y-4">
        <p className="text-[14.5px] font-bold tracking-[-0.01em] text-white">
          {mobileMonthLabel}
        </p>

        <div className="flex items-center justify-between gap-2">
          {mobileStrip.map((item) => (
            <button
              key={item.day}
              type="button"
              onClick={() => onSelectDay?.(item.day)}
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[14px] tabular-nums transition-all cursor-pointer ${getDateCircleClasses(
                item,
                selectedDay === item.day,
              )}`}
            >
              {item.day}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Full Blue Calendar + Slot List */}
      <div className="hidden lg:flex lg:flex-col lg:justify-between lg:h-full gap-6">
        <div className="space-y-5">
          {/* Calendar Header */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] xl:text-[20px] font-bold tracking-[-0.015em] text-white">
              {monthLabel}
            </h2>
            <span className="rounded-full bg-white/18 px-3 py-1 text-[11.5px] font-semibold text-white tabular-nums">
              {timezoneLabel}
            </span>
          </div>

          {/* Weekday Pill Strip */}
          <div className="grid grid-cols-7 rounded-full bg-white/12 ring-1 ring-inset ring-white/20 px-2 py-2 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="text-[11px] font-semibold tracking-wider text-white/85"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Circular Date Grid */}
          <div className="grid grid-cols-7 gap-y-4 text-center">
            {gridDays.map((item, idx) => (
              <div
                key={`${item.day}-${idx}`}
                className="flex items-center justify-center"
              >
                <button
                  type="button"
                  onClick={() => onSelectDay?.(item.day)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-[13.5px] tabular-nums transition-all cursor-pointer ${getDateCircleClasses(
                    item,
                    selectedDay === item.day && item.type !== "today",
                  )}`}
                >
                  {item.day}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Scheduled Slots + Legend */}
        <div className="space-y-4">
          <div className="space-y-2.5">
            <p className="text-[13px] font-bold text-white/95">
              Slot Terjadwal Desember (WIB)
            </p>

            {slotRows.length === 0 ? (
              <div className="rounded-2xl bg-white/12 px-4 py-3 text-[12.5px] text-white/80">
                Belum ada slot jadwal tayang bulan ini.
              </div>
            ) : (
              <div className="space-y-2">
                {slotRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectDay?.(row.day)}
                    className={`w-full flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-[13px] transition-colors cursor-pointer ${
                      row.isConflict
                        ? "bg-amber-400/22 text-amber-100 ring-1 ring-inset ring-amber-300/75 hover:bg-amber-400/30"
                        : "bg-white/12 text-white ring-1 ring-inset ring-white/20 hover:bg-white/20"
                    }`}
                  >
                    <span className="truncate font-semibold">{row.label}</span>
                    <span
                      className={`shrink-0 text-[12px] font-bold tabular-nums ${
                        row.isConflict ? "text-amber-200" : "text-white/90"
                      }`}
                    >
                      {row.rightLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] font-medium text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              <span>Hari ini (22 Des)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span>Bentrok (26 Des)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
              <span>Alternatif Kosong</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
