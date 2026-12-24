import "server-only";
import type { CreatorEventRecord } from "@/server/repositories/schedule.repository";

export const DEFAULT_SCHEDULE_TIMEZONE = "Asia/Jakarta";

export interface ScheduleConflictEvent {
  id: string;
  title: string;
  eventType: string;
  startsAt: string;
}

export interface ScheduleCheckResult {
  timezone: string;
  requestedDate: string | null;
  parsedTargetDate: string | null;
  hasConflict: boolean;
  conflictingEvents: ScheduleConflictEvent[];
  suggestedAvailableDates: string[];
  note: string;
}

const INDONESIAN_MONTHS: Record<string, number> = {
  januari: 1,
  jan: 1,
  februari: 2,
  feb: 2,
  maret: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  jun: 6,
  juli: 7,
  jul: 7,
  agustus: 8,
  agu: 8,
  agt: 8,
  aug: 8,
  september: 9,
  sep: 9,
  oktober: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nov: 11,
  desember: 12,
  des: 12,
  dec: 12,
};

/**
 * Formats a Date into YYYY-MM-DD in the specified IANA timezone (default Asia/Jakarta).
 */
export function formatDateInTimezone(
  date: Date,
  timezone = DEFAULT_SCHEDULE_TIMEZONE,
): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Parses common ISO, DD/MM/YYYY, or Indonesian date strings into YYYY-MM-DD.
 */
export function parseScheduleDateString(
  rawDate: string | null | undefined,
  referenceNow = new Date(),
  timezone = DEFAULT_SCHEDULE_TIMEZONE,
): string | null {
  if (!rawDate) return null;
  const trimmed = rawDate.trim();
  if (!trimmed) return null;

  // ISO YYYY-MM-DD (optionally with time)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidYmd(year, month, day)) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidYmd(year, month, day)) {
      return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Indonesian/English text date e.g. "28 Desember 2026" or "28 Des"
  const textMatch = trimmed.match(
    /\b(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?\b/,
  );
  if (textMatch && textMatch[1] && textMatch[2]) {
    const day = Number(textMatch[1]);
    const monthName = textMatch[2].toLowerCase();
    const month = INDONESIAN_MONTHS[monthName];
    const currentYear = Number(
      formatDateInTimezone(referenceNow, timezone).slice(0, 4),
    );
    const year = textMatch[3] ? Number(textMatch[3]) : currentYear;
    if (month && isValidYmd(year, month, day)) {
      return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Fallback native Date parse only when string contains digits and year
  if (/\d{4}/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return formatDateInTimezone(parsed, timezone);
    }
  }

  return null;
}

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const test = new Date(Date.UTC(year, month - 1, day));
  return (
    test.getUTCFullYear() === year &&
    test.getUTCMonth() === month - 1 &&
    test.getUTCDate() === day
  );
}

function addDaysToYmd(ymd: string, days: number): string {
  const parts = ymd.split("-").map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/**
 * Pure deterministic schedule conflict evaluator (FR-07, Phase B5.2).
 * Checks same-day conflicts in creator timezone and proposes up to 3 free dates.
 */
export function evaluateScheduleConflicts(params: {
  requestedDate: string | null | undefined;
  existingEvents: readonly Pick<
    CreatorEventRecord,
    "id" | "title" | "eventType" | "startsAt"
  >[];
  timezone?: string;
  referenceNow?: Date;
  maxSuggestions?: number;
}): ScheduleCheckResult {
  const timezone = params.timezone ?? DEFAULT_SCHEDULE_TIMEZONE;
  const referenceNow = params.referenceNow ?? new Date();
  const maxSuggestions = params.maxSuggestions ?? 3;

  const parsedTargetDate = parseScheduleDateString(
    params.requestedDate,
    referenceNow,
    timezone,
  );

  if (!parsedTargetDate) {
    return {
      timezone,
      requestedDate: params.requestedDate ?? null,
      parsedTargetDate: null,
      hasConflict: false,
      conflictingEvents: [],
      suggestedAvailableDates: [],
      note: "Tanggal tayang atau tenggat belum disebutkan secara spesifik sehingga bentrok jadwal belum dapat diperiksa.",
    };
  }

  const busyDates = new Set<string>();
  const conflictingEvents: ScheduleConflictEvent[] = [];

  for (const event of params.existingEvents) {
    const eventYmd = formatDateInTimezone(event.startsAt, timezone);
    busyDates.add(eventYmd);
    if (eventYmd === parsedTargetDate) {
      conflictingEvents.push({
        id: event.id,
        title: event.title,
        eventType: event.eventType,
        startsAt: event.startsAt.toISOString(),
      });
    }
  }

  const hasConflict = conflictingEvents.length > 0;
  const suggestedAvailableDates: string[] = [];

  if (hasConflict) {
    for (let offset = 1; offset <= 14 && suggestedAvailableDates.length < maxSuggestions; offset += 1) {
      const candidate = addDaysToYmd(parsedTargetDate, offset);
      if (!busyDates.has(candidate)) {
        suggestedAvailableDates.push(candidate);
      }
    }
  }

  const note = hasConflict
    ? `Terdapat ${conflictingEvents.length} jadwal bentrok pada tanggal ${parsedTargetDate} (${timezone}). Usulan tanggal kosong terdekat: ${suggestedAvailableDates.join(", ") || "tidak tersedia dalam 14 hari ke depan"}.`
    : `Tanggal ${parsedTargetDate} (${timezone}) tersedia dan tidak bentrok dengan jadwal Anda.`;

  return {
    timezone,
    requestedDate: params.requestedDate ?? null,
    parsedTargetDate,
    hasConflict,
    conflictingEvents,
    suggestedAvailableDates,
    note,
  };
}
