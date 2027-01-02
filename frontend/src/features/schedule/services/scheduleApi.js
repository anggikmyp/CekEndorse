import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import {
  buildScheduleViewModel,
  mockCreateScheduleEvent,
  mockFetchSchedule,
} from "./scheduleMock";

async function getToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token;
}

function normalizeLiveEvent(ev, idx) {
  const startsAt = ev.startsAt || ev.starts_at || new Date().toISOString();
  const d = new Date(startsAt);
  const dateKey = !Number.isNaN(d.getTime())
    ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d)
    : "2026-12-24";
  const timeLabel = !Number.isNaN(d.getTime())
    ? `${new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      }).format(d)} WIB`
    : "19:00 WIB";

  return {
    id: ev.id || `live-ev-${idx}`,
    title: ev.title || "Slot Jadwal Tayang",
    eventType: ev.eventType || ev.event_type || "publish",
    dateKey,
    day: Number(dateKey.split("-")[2]) || 24,
    timeLabel,
    startsAt,
    status: "scheduled",
  };
}

export async function fetchCreatorSchedule({ simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockFetchSchedule({ simulateState });
  }
  const token = await getToken();
  const res = await apiRequest("/api/events", {
    accessToken: token,
    signal,
  });
  const items = Array.isArray(res?.data?.items)
    ? res.data.items.map(normalizeLiveEvent)
    : [];
  return buildScheduleViewModel(items);
}

export async function createCreatorScheduleEvent({
  title,
  eventType = "publish",
  date,
  time = "19:00",
}) {
  if (USE_MOCK_AUTH) {
    return mockCreateScheduleEvent({ title, eventType, date, time });
  }
  const token = await getToken();
  await apiRequest("/api/events", {
    method: "POST",
    accessToken: token,
    body: {
      title: title.trim(),
      eventType,
      startsAt: `${date}T${time}:00+07:00`,
    },
  });
  return fetchCreatorSchedule();
}
