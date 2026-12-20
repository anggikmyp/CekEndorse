export const ALLOWED_CORS_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
export const ALLOWED_CORS_HEADERS =
  "Content-Type, Authorization, Idempotency-Key, x-request-id, x-correlation-id, x-cron-secret";

export function parseAllowedOrigins(rawValue: string | undefined): string[] {
  const value =
    rawValue && rawValue.trim().length > 0
      ? rawValue
      : "http://localhost:5173,http://localhost:3000";
  return value
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter((origin) => origin.length > 0);
}

export function resolveCorsHeaders(
  origin: string | null,
  allowedOrigins: readonly string[],
): Record<string, string> {
  const baseHeaders: Record<string, string> = {
    Vary: "Origin",
  };

  if (!origin) {
    return baseHeaders;
  }

  const normalizedOrigin = origin.trim().replace(/\/+$/, "");
  if (!allowedOrigins.includes(normalizedOrigin)) {
    return baseHeaders;
  }

  return {
    ...baseHeaders,
    "Access-Control-Allow-Origin": normalizedOrigin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": ALLOWED_CORS_METHODS,
    "Access-Control-Allow-Headers": ALLOWED_CORS_HEADERS,
    "Access-Control-Expose-Headers": "x-request-id",
  };
}
