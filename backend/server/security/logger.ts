import "server-only";

export type LogLevel = "debug" | "info" | "warn" | "error";

const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|authorization|cookie|api[-_]?key|service[-_]?role|offer[-_]?text|raw[-_]?text|message[-_]?body|prompt|draft)/i;

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const ID_PHONE_PATTERN = /(?<!\w)(?:\+62|62|0)8[1-9][0-9\s-]{6,13}\b/g;

function sanitizeString(value: string): string {
  return value
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .replace(ID_PHONE_PATTERN, "[REDACTED_PHONE]");
}

export function sanitizeLogMetadata(
  value: unknown,
  depth = 0,
): unknown {
  if (depth > 5) {
    return "[TRUNCATED]";
  }

  if (typeof value === "string") {
    return sanitizeString(value);
  }

  if (
    value === null ||
    value === undefined ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeString(value.message),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeLogMetadata(item, depth + 1));
  }

  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        result[key] = "[REDACTED]";
      } else {
        result[key] = sanitizeLogMetadata(entry, depth + 1);
      }
    }
    return result;
  }

  return "[UNSERIALIZABLE]";
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  requestId?: string;
  context?: Record<string, unknown>;
}

function emit(
  level: LogLevel,
  message: string,
  meta?: { requestId?: string; [key: string]: unknown },
): LogEntry {
  const { requestId, ...rest } = meta ?? {};
  const sanitizedContext =
    Object.keys(rest).length > 0
      ? (sanitizeLogMetadata(rest) as Record<string, unknown>)
      : undefined;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message: sanitizeString(message),
    ...(requestId ? { requestId } : {}),
    ...(sanitizedContext ? { context: sanitizedContext } : {}),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }

  return entry;
}

export const logger = {
  debug: (message: string, meta?: { requestId?: string; [key: string]: unknown }) =>
    emit("debug", message, meta),
  info: (message: string, meta?: { requestId?: string; [key: string]: unknown }) =>
    emit("info", message, meta),
  warn: (message: string, meta?: { requestId?: string; [key: string]: unknown }) =>
    emit("warn", message, meta),
  error: (message: string, meta?: { requestId?: string; [key: string]: unknown }) =>
    emit("error", message, meta),
};
