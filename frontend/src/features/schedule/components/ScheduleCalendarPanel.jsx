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
 * Left Column (7 cols Desktop) & Top Strip (Mobile) — Blue Gradient Calendar Card.
 */
export function ScheduleCalendarPanel({
  schedule,
  selectedDay,
  onSelectDay,
}) {
  const {
    monthLabel = "Desember 2026",
    mobileMonthLabel = "Desember 2026 · 1 Bentrok",
    gridDays = [],
    slotRows = [],
    mobileStrip = [],
  } = schedule || {};

  const cleanMonthTitle = String(monthLabel).replace(
    /^Kalender Tayang\s*·\s*/i,
    "",
  );

  return (
    <section
      aria-label="Kalender Tayang"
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
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[14px] tabular-nums transition-all ${getDateCircleClasses(
                item,
                selectedDay === item.day,
              )}`}
            >
              {item.day}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Full Blue Calendar + Clean Hairlined Agenda List */}
      <div className="hidden lg:flex lg:flex-col lg:justify-between lg:h-full gap-6">
        <div className="space-y-4">
          {/* Calendar Header */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] xl:text-[19px] font-bold tracking-[-0.015em] text-white">
              {cleanMonthTitle}
            </h2>
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white">
              WIB
            </span>
          </div>

          {/* Weekday Strip */}
          <div className="grid grid-cols-7 border-y border-white/15 py-2 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="text-[11px] font-semibold tracking-wider text-white/80"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Circular Date Grid */}
          <div className="grid grid-cols-7 gap-y-3 text-center">
            {gridDays.map((item, idx) => (
              <div
                key={`${item.day}-${idx}`}
                className="flex items-center justify-center"
              >
                <button
                  type="button"
                  onClick={() => onSelectDay?.(item.day)}
                  className={`flex h-9 w-9 xl:h-10 xl:w-10 items-center justify-center rounded-full text-[13.5px] tabular-nums transition-all ${getDateCircleClasses(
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

        {/* Bottom Agenda List + Legend */}
        <div className="space-y-3.5 border-t border-white/15 pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-white">
              Agenda Bulan Ini
            </p>
            <div className="flex flex-wrap items-center gap-3.5 text-[11.5px] font-medium text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-white" />
                <span>Hari ini</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-300" />
                <span>Bentrok</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                <span>Tanggal kosong</span>
              </span>
            </div>
          </div>

          {slotRows.length === 0 ? (
            <p className="text-[12.5px] text-white/80">
              Belum ada jadwal tayang yang tercatat bulan ini.
            </p>
          ) : (
            <div className="divide-y divide-white/15">
              {slotRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onSelectDay?.(row.day)}
                  className={`w-full flex items-center justify-between gap-3 py-2.5 text-left text-[13px] transition-colors ${
                    row.isConflict
                      ? "my-1 rounded-2xl bg-amber-400/22 px-3.5 text-amber-100 ring-1 ring-inset ring-amber-300/75 hover:bg-amber-400/30"
                      : "px-1 text-white hover:text-white/80"
                  }`}
                >
                  <span className="truncate font-semibold">{row.label}</span>
                  <span
                    className={`shrink-0 text-[12px] font-bold tabular-nums ${
                      row.isConflict ? "text-amber-200" : "text-white/85"
                    }`}
                  >
                    {row.rightLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
