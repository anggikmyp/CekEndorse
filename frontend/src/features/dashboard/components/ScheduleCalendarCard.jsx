import { ChevronDown } from "lucide-react";

const WEEKDAYS = ["S", "S", "R", "K", "J", "S", "M"];

function getDayCellClasses(day) {
  if (day.type === "today") {
    return "bg-white text-brand-primary font-bold shadow-sm";
  }
  if (day.type === "conflict") {
    return "bg-amber-400/20 text-amber-200 font-bold ring-2 ring-amber-400";
  }
  if (day.type === "done") {
    return "bg-emerald-400/35 text-white font-semibold";
  }
  if (day.type === "scheduled") {
    return "bg-white/25 text-white font-semibold";
  }
  return day.muted ? "text-white/40" : "text-white/90";
}

/**
 * Primary Blue Gradient Card (color/card/primary: #2563EB -> #5492FF):
 * - Desktop: Full monthly mini calendar WIB + 4-dot legend.
 * - Mobile: Compact 5-day horizontal strip + conflict highlight.
 */
export function ScheduleCalendarCard({ calendar }) {
  const {
    monthLabel = "Des 2026 · WIB",
    conflictSummary = "Tidak ada bentrok",
    conflictLegend = "Bentrok (0)",
    days = [],
    mobileStrip = [],
  } = calendar || {};

  return (
    <section
      aria-label="Jadwal Tayang dan Tenggat WIB"
      className="rounded-[24px] bg-[linear-gradient(180deg,#2563EB_0%,#5492FF_100%)] p-4 sm:p-5 lg:p-6 text-white shadow-blue-cta flex flex-col justify-between"
    >
      {/* Mobile Compact 5-Day Strip */}
      <div className="lg:hidden space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold tracking-[-0.01em]">
            Jadwal Terdekat (WIB)
          </h2>
          <span className="text-[12px] font-semibold text-amber-200 tabular-nums">
            {conflictSummary}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          {mobileStrip.map((item, idx) => (
            <div
              key={`${item.day}-${idx}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[14px] tabular-nums transition-transform ${getDayCellClasses(
                item,
              )}`}
            >
              {item.day}
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Full Mini Calendar */}
      <div className="hidden lg:flex lg:flex-col lg:h-full justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-bold tracking-[-0.015em]">
              Jadwal Tayang &amp; Tenggat
            </h2>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-white/90 tabular-nums">
              {monthLabel}
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>

          <div className="grid grid-cols-7 gap-y-2 text-center">
            {WEEKDAYS.map((wd, idx) => (
              <span
                key={`${wd}-${idx}`}
                className="text-[11px] font-semibold text-white/75 pb-1"
              >
                {wd}
              </span>
            ))}

            {days.map((item, idx) => (
              <div
                key={`${item.day}-${idx}`}
                className="flex items-center justify-center"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[12.5px] tabular-nums ${getDayCellClasses(
                    item,
                  )}`}
                >
                  {item.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Dot Legend */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] text-white/90">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white" />
            Hari ini
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/40" />
            Terjadwal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            Selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full ring-2 ring-amber-300 bg-transparent" />
            {conflictLegend}
          </span>
        </div>
      </div>
    </section>
  );
}
