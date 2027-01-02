const MOCK_REMINDERS_KEY = "cekendorse_mock_reminders_v1";

const SEED_REMINDERS = [
  {
    id: "rem-1",
    title: "Upload Draft IG Reels · Loka Coffee Roasters",
    shortTitle: "Upload Draft Loka Coffee",
    date: "2026-12-23",
    time: "14:00",
    dateDisplay: "Rabu, 23 Des 2026 · 14:00 WIB (UTC+7)",
    nextDisplay: "Besok, 23 Des 2026 · 14:00 WIB",
    dealCode: "DL-2026-038 (Loka Coffee)",
    dealShort: "Deal DL-2026-038",
    status: "scheduled",
  },
  {
    id: "rem-2",
    title: "Follow-up Respons Brand · GlowNusa Skincare",
    shortTitle: "Follow-up GlowNusa Skincare",
    date: "2026-12-24",
    time: "10:00",
    dateDisplay: "Kamis, 24 Des 2026 · 10:00 WIB (UTC+7)",
    nextDisplay: "24 Des 2026 · 10:00 WIB",
    dealCode: "DL-2026-042 (GlowNusa)",
    dealShort: "Deal DL-2026-042",
    status: "scheduled",
  },
  {
    id: "rem-3",
    title: "Cek Pelunasan 50% · Kopi Senja",
    shortTitle: "Cek Pelunasan Kopi Senja",
    date: "2026-12-28",
    time: "09:00",
    dateDisplay: "Senin, 28 Des 2026 · 09:00 WIB (UTC+7)",
    nextDisplay: "28 Des 2026 · 09:00 WIB",
    dealCode: "DL-2026-043 (Kopi Senja)",
    dealShort: "Deal DL-2026-043",
    status: "waiting_publish",
  },
  {
    id: "rem-4",
    title: "Kirim Bukti Tayang · Sinar Teh Nusantara",
    shortTitle: "Bukti Tayang Sinar Teh",
    date: "2026-12-18",
    time: "18:00",
    dateDisplay: "Jumat, 18 Des 2026 · 18:00 WIB (UTC+7)",
    nextDisplay: "18 Des 2026 · 18:00 WIB",
    dealCode: "DL-2026-029 (Sinar Teh)",
    dealShort: "Deal DL-2026-029",
    status: "done",
  },
];

export const REMINDER_STATUS_META = {
  scheduled: { label: "Terjadwal", tone: "info" },
  waiting_publish: { label: "Menunggu Tayang", tone: "warning" },
  done: { label: "Selesai", tone: "success" },
};

export function formatReminderDateDisplay(dateStr, timeStr) {
  if (!dateStr) return `${timeStr || "10:00"} WIB (UTC+7)`;
  const d = new Date(`${dateStr}T${timeStr || "10:00"}:00+07:00`);
  if (Number.isNaN(d.getTime())) {
    return `${dateStr} · ${timeStr || "10:00"} WIB (UTC+7)`;
  }
  const dayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
  return `${dayLabel} · ${timeStr || "10:00"} WIB (UTC+7)`;
}

export function loadMockReminders() {
  try {
    const raw = localStorage.getItem(MOCK_REMINDERS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_REMINDERS_KEY, JSON.stringify(SEED_REMINDERS));
      return SEED_REMINDERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_REMINDERS;
  } catch {
    return SEED_REMINDERS;
  }
}

export function saveMockReminders(items) {
  localStorage.setItem(MOCK_REMINDERS_KEY, JSON.stringify(items));
}
