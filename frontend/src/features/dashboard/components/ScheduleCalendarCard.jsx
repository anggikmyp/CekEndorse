import { useState } from "react";
import { Link } from "react-router-dom";

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function getDayCellClasses(day, isSelected) {
  if (isSelected) {
    return "bg-white text-brand-primary font-bold shadow-sm";
  }
  if (day.type === "today") {
    return "bg-white/30 text-white font-bold ring-1 ring-white/70";
  }
  if (day.type === "conflict") {
    return "bg-amber-400/25 text-amber-100 font-bold ring-1 ring-amber-300";
  }
  if (day.type === "overdue") {
    return "bg-red-400/35 text-white font-semibold";
  }
  if (day.type === "scheduled") {
    return "bg-white/20 text-white font-semibold";
  }
  return day.muted ? "text-white/35" : "text-white/90 hover:bg-white/15";
}

function getAgendaDotClass(type, isActive) {
  if (isActive) return "bg-brand-primary";
  if (type === "conflict") return "bg-amber-300";
  if (type === "overdue") return "bg-red-300";
  if (type === "done") return "bg-emerald-300";
  return "bg-white/75";
}

/**
 * Primary Blue Gradient Split Calendar + Monthly Agenda Card (#2563EB -> #5492FF):
 * - Desktop: Left compact square calendar | Right aligned monthly agenda | Seamless bottom bar.
 * - Mobile: Compact 5-day horizontal strip + conflict highlight.
 */
export function ScheduleCalendarCard({ calendar }) {
  const {
    monthLabel = "Desember 2026",
    conflictSummary = "Tidak ada bentrok",
    days = [],
    mobileStrip = [],
    agendaItems = [],
  } = calendar || {};

  const displayMonthLabel = monthLabel.replace(/\s*·\s*WIB$/i, "").trim();

  const defaultSelected =
    days.find((d) => d.type === "today")?.day ??
    agendaItems[0]?.day ??
    null;

  const [selectedDay, setSelectedDay] = useState(defaultSelected);

  const selectedAgenda = agendaItems.filter((item) => item.day === selectedDay);

  return (
    <section
      aria-label="Jadwal Tayang dan Tenggat"
      className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] text-white shadow-bento overflow-hidden flex flex-col justify-between"
    >
      {/* Mobile Compact 5-Day Strip */}
      <div className="lg:hidden p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold tracking-[-0.01em]">
            Jadwal Terdekat
          </h2>
          <span className="text-[12px] font-semibold text-amber-200 tabular-nums">
            {conflictSummary}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          {mobileStrip.map((item, idx) => (
            <div
              key={`${item.day}-${idx}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[14px] tabular-nums ${getDayCellClasses(
                item,
                item.type === "today",
              )}`}
            >
              {item.day}
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Split 2-Panel Calendar + Monthly Agenda */}
      <div className="hidden lg:flex lg:flex-col lg:h-full lg:min-h-0">
        <div className="flex-1 min-h-0 flex">
          {/* Left Panel: Square Compact Month Calendar */}
          <div className="shrink-0 w-67 [@media(min-width:1280px)_and_(min-height:860px)]:w-[310px] px-4 [@media(min-width:1280px)_and_(min-height:860px)]:px-5 py-4 flex flex-col justify-center min-h-0">
            <div className="w-full max-w-61 [@media(min-width:1280px)_and_(min-height:860px)]:max-w-70 mx-auto">
              {/* Header aligned horizontally with Right Panel header */}
              <div className="flex h-6 items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] [@media(min-width:1280px)_and_(min-height:860px)]:text-[16px] font-bold tracking-[-0.015em] tabular-nums">
                  {displayMonthLabel}
                </h2>
              </div>

              <div className="grid grid-cols-7 gap-1 [@media(min-width:1280px)_and_(min-height:860px)]:gap-1.5 text-center border-b border-white/15 pb-1.5 mb-2">
                {WEEKDAYS.map((wd) => (
                  <span
                    key={wd}
                    className="text-[11px] font-semibold text-white/75"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 [@media(min-width:1280px)_and_(min-height:860px)]:gap-1.5 text-center">
                {days.map((item, idx) => {
                  const isSelected = !item.muted && item.day === selectedDay;
                  const hasEvent =
                    !item.muted &&
                    (item.type === "scheduled" ||
                      item.type === "conflict" ||
                      item.type === "overdue");

                  return (
                    <div
                      key={`${item.day}-${idx}`}
                      className="flex items-center justify-center"
                    >
                      <button
                        type="button"
                        disabled={item.muted}
                        onClick={() => !item.muted && setSelectedDay(item.day)}
                        className={`relative flex aspect-square w-full max-w-8 [@media(min-width:1280px)_and_(min-height:860px)]:max-w-9 items-center justify-center rounded-[9px] [@media(min-width:1280px)_and_(min-height:860px)]:rounded-[10px] text-[12px] [@media(min-width:1280px)_and_(min-height:860px)]:text-[13px] font-medium tabular-nums transition-all disabled:cursor-default ${getDayCellClasses(
                          item,
                          isSelected,
                        )}`}
                      >
                        <span>{item.day}</span>
                        {hasEvent && !isSelected && (
                          <span
                            className={`absolute bottom-1 h-1 w-1 rounded-full ${
                              item.type === "conflict"
                                ? "bg-amber-300"
                                : item.type === "overdue"
                                  ? "bg-red-300"
                                  : "bg-white"
                            }`}
                          />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Monthly Scheduled Agenda List */}
          <div className="flex-1 min-w-0 border-l border-white/15 px-4 [@media(min-width:1280px)_and_(min-height:860px)]:px-5 py-4 flex flex-col min-h-0">
            <div className="flex h-6 items-center justify-between gap-2 mb-3 shrink-0">
              <p className="text-[12px] font-bold uppercase tracking-wider text-white/90">
                Agenda Bulan Ini
              </p>
              <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                {agendaItems.length}
              </span>
            </div>

            {agendaItems.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-center px-2">
                <p className="text-[12.5px] text-white/80">
                  Belum ada jadwal tayang bulan ini.
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 max-h-51 workspace-lock-scroll-list overflow-y-auto snap-y snap-mandatory space-y-2 py-0.5 pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/30 [&::-webkit-scrollbar-track]:bg-transparent [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.35)_transparent]">
                {agendaItems.map((ag) => {
                  const isActive = ag.day === selectedDay;
                  return (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => setSelectedDay(ag.day)}
                      className={`snap-start w-full rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                        isActive
                          ? "bg-white text-brand-primary shadow-btn"
                          : ag.type === "conflict"
                            ? "bg-amber-400/20 text-white ring-1 ring-inset ring-amber-300/70 hover:bg-amber-400/30"
                            : ag.type === "overdue"
                              ? "bg-red-400/25 text-white ring-1 ring-inset ring-red-300/75 hover:bg-red-400/35"
                              : "bg-white/12 text-white hover:bg-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${getAgendaDotClass(
                              ag.type,
                              isActive,
                            )}`}
                          />
                          <span
                            className={`truncate text-[12.5px] font-bold ${
                              isActive ? "text-fg-primary" : "text-white"
                            }`}
                          >
                            {ag.title}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                            isActive ? "text-brand-primary" : "text-white/80"
                          }`}
                        >
                          {ag.dateLabel}
                        </span>
                      </div>
                      <p
                        className={`mt-1 pl-3.5 truncate text-[11.5px] ${
                          isActive
                            ? "text-fg-secondary"
                            : ag.type === "conflict"
                              ? "text-amber-200 font-medium"
                              : ag.type === "overdue"
                                ? "text-red-200 font-medium"
                                : "text-white/80"
                        }`}
                      >
                        {ag.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Seamless Bottom Summary Bar */}
        <div className="shrink-0 border-t border-white/15 px-5 py-3 flex items-center justify-between gap-3">
          <p className="truncate text-[12px] text-white/90 tabular-nums">
            {selectedAgenda.length > 0 ? (
              <>
                <span className="font-bold">{selectedAgenda[0].dateLabel}:</span>{" "}
                {selectedAgenda.map((a) => a.title).join(" & ")}
                {selectedAgenda.length > 1 ? " (Bentrok)" : ""}
              </>
            ) : (
              <>
                Status jadwal:{" "}
                <span className="font-semibold text-amber-200">
                  {conflictSummary}
                </span>
              </>
            )}
          </p>

          <Link
            to="/creator/schedule"
            className="shrink-0 rounded-full bg-white px-4 py-1.5 text-[12px] font-semibold text-brand-primary shadow-btn transition-colors hover:bg-blue-50"
          >
            Lihat Jadwal
          </Link>
        </div>
      </div>
    </section>
  );
}
