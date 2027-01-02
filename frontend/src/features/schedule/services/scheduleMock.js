import { ApiClientError } from "@/lib/apiClient";

const MOCK_EVENTS_KEY = "cekendorse_mock_schedule_events_v1";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED_SCHEDULE_EVENTS = [
  {
    id: "ev-1",
    title: "Sora Beauty (1 IG Story)",
    eventType: "publish",
    dateKey: "2026-12-14",
    day: 14,
    timeLabel: "18:00 WIB",
    startsAt: "2026-12-14T18:00:00+07:00",
    status: "done",
  },
  {
    id: "ev-2",
    title: "Velo Drink (1 TikTok)",
    eventType: "publish",
    dateKey: "2026-12-17",
    day: 17,
    timeLabel: "19:00 WIB",
    startsAt: "2026-12-17T19:00:00+07:00",
    status: "scheduled",
  },
  {
    id: "ev-3",
    title: "Loka Coffee (1 IG Reels)",
    eventType: "publish",
    dateKey: "2026-12-24",
    day: 24,
    timeLabel: "19:00 WIB",
    startsAt: "2026-12-24T19:00:00+07:00",
    status: "scheduled",
  },
  {
    id: "ev-4",
    title: "Kopi Senja (2 Reels)",
    eventType: "publish",
    dateKey: "2026-12-26",
    day: 26,
    timeLabel: "19:00 WIB",
    startsAt: "2026-12-26T19:00:00+07:00",
    status: "conflict",
  },
  {
    id: "ev-5",
    title: "GlowNusa Skincare (3 TikTok)",
    eventType: "publish",
    dateKey: "2026-12-26",
    day: 26,
    timeLabel: "19:00 WIB",
    startsAt: "2026-12-26T19:00:00+07:00",
    status: "conflict",
  },
];

export const MOCK_ALTERNATIVE_SLOTS = [
  {
    id: "alt-1",
    dateKey: "2026-12-29",
    day: 29,
    dateLabel: "Selasa, 29 Des 2026 · 19:00 WIB",
    shortLabel: "29 Des 2026 (WIB)",
    reason: "Slot kosong · Jarak aman 3 hari dari Kopi Senja",
    recommended: true,
  },
  {
    id: "alt-2",
    dateKey: "2026-12-30",
    day: 30,
    dateLabel: "Rabu, 30 Des 2026 · 18:00 WIB",
    shortLabel: "30 Des 2026 (WIB)",
    reason: "Slot kosong · Bebas bentrok kategori skincare",
    recommended: false,
  },
  {
    id: "alt-3",
    dateKey: "2027-01-02",
    day: 2,
    dateLabel: "Sabtu, 02 Jan 2027 · 11:00 WIB",
    shortLabel: "02 Jan 2027 (WIB)",
    reason: "Slot kosong · Akhir pekan prime time",
    recommended: false,
  },
];

function loadEvents() {
  try {
    const raw = localStorage.getItem(MOCK_EVENTS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_EVENTS_KEY, JSON.stringify(SEED_SCHEDULE_EVENTS));
      return SEED_SCHEDULE_EVENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_SCHEDULE_EVENTS;
  } catch {
    return SEED_SCHEDULE_EVENTS;
  }
}

export function buildScheduleViewModel(events) {
  const byDate = {};
  for (const ev of events) {
    const key = ev.dateKey || String(ev.startsAt || "").slice(0, 10);
    if (!key) continue;
    if (!byDate[key]) byDate[key] = [];
    byDate[key].push(ev);
  }

  const conflicts = Object.entries(byDate)
    .filter(([, list]) => list.length > 1)
    .map(([dateKey, list]) => {
      const dayNum = Number(dateKey.split("-")[2]);
      return {
        dateKey,
        day: dayNum,
        dateLabel: `${dayNum} Des 2026 (WIB)`,
        items: list,
        summary:
          list.length >= 2
            ? `Tawaran ${list[1].title} bertabrakan dengan slot ${list[0].title} pada tanggal tayang yang sama.`
            : "Terdapat bentrok jadwal pada tanggal yang sama.",
      };
    });

  const conflictDays = new Set(conflicts.map((c) => c.day));
  const scheduledDays = new Set(
    events
      .filter((ev) => !conflictDays.has(ev.day))
      .map((ev) => ev.day),
  );
  const altDays = new Set(MOCK_ALTERNATIVE_SLOTS.map((a) => a.day));

  // 3-week focus grid matching reference PNG (14 Des .. 3 Jan, Mon-Sun)
  const gridDays = [
    14, 15, 16, 17, 18, 19, 20,
    21, 22, 23, 24, 25, 26, 27,
    28, 29, 30, 31, 1, 2, 3,
  ].map((day, idx) => {
    const isNextMonth = idx >= 18;
    let type = "normal";
    if (!isNextMonth && day === 22) type = "today";
    else if (!isNextMonth && conflictDays.has(day)) type = "conflict";
    else if (altDays.has(day)) type = "alternative";
    else if (!isNextMonth && day === 14) type = "done";
    else if (!isNextMonth && scheduledDays.has(day)) type = "scheduled";

    return {
      day,
      isNextMonth,
      type,
    };
  });

  // Grouped slot rows for display below calendar
  const slotRows = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .filter(([dateKey]) => dateKey >= "2026-12-22")
    .map(([dateKey, list]) => {
      const dayNum = Number(dateKey.split("-")[2]);
      const isConflict = list.length > 1;
      return {
        id: dateKey,
        day: dayNum,
        isConflict,
        label: isConflict
          ? `${dayNum} Des · ${list.map((i) => i.title.split(" (")[0]).join(" vs ")} (${list.length} Slot)`
          : `${dayNum} Des · ${list[0].title}`,
        rightLabel: isConflict ? "Bentrok WIB" : list[0].timeLabel || "19:00 WIB",
      };
    });

  const mobileStrip = [22, 24, 26, 29, 30].map((day) => {
    let type = "normal";
    if (day === 22) type = "today";
    else if (conflictDays.has(day)) type = "conflict";
    else if (altDays.has(day)) type = "alternative";
    else if (scheduledDays.has(day)) type = "scheduled";
    return { day, type };
  });

  return {
    monthLabel: "Kalender Tayang · Desember 2026",
    mobileMonthLabel: `Desember 2026 · ${conflicts.length} Bentrok`,
    timezoneLabel: "WIB (UTC+7)",
    events,
    conflicts,
    alternatives: MOCK_ALTERNATIVE_SLOTS,
    gridDays,
    slotRows,
    mobileStrip,
  };
}

export async function mockFetchSchedule({ simulateState } = {}) {
  await delay(250);
  if (simulateState === "error") {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat jadwal tayang WIB. Silakan coba lagi.",
      status: 503,
    });
  }
  if (simulateState === "empty") {
    return buildScheduleViewModel([]);
  }
  const events = loadEvents();
  return buildScheduleViewModel(events);
}

export async function mockCreateScheduleEvent({
  title,
  eventType = "publish",
  date,
  time = "19:00",
}) {
  await delay(300);
  const current = loadEvents();
  const dayNum = Number(String(date).split("-")[2]) || 28;
  const created = {
    id: `ev-${Date.now()}`,
    title: title.trim(),
    eventType,
    dateKey: date,
    day: dayNum,
    timeLabel: `${time} WIB`,
    startsAt: `${date}T${time}:00+07:00`,
    status: "scheduled",
  };
  const next = [...current, created];
  localStorage.setItem(MOCK_EVENTS_KEY, JSON.stringify(next));
  return buildScheduleViewModel(next);
}
