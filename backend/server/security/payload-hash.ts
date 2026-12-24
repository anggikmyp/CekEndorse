import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Recursively sorts object keys so semantically identical JSON payloads
 * always serialize to the exact same canonical string (Architecture ADR-005).
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const sortedKeys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();

  const entries = sortedKeys.map(
    (key) => `${JSON.stringify(key)}:${canonicalizeJson(record[key])}`,
  );
  return `{${entries.join(",")}}`;
}

/**
 * Computes a deterministic SHA-256 hex digest over the canonical JSON payload.
 */
export function computePayloadHash(payload: unknown): string {
  const canonical = canonicalizeJson(payload);
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

/**
 * Constant-time payload hash comparison to verify approval integrity.
 */
export function verifyPayloadHash(
  payload: unknown,
  expectedHash: string,
): boolean {
  const actualHash = computePayloadHash(payload);
  const actualBuf = Buffer.from(actualHash, "utf8");
  const expectedBuf = Buffer.from(expectedHash.trim().toLowerCase(), "utf8");

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(actualBuf, expectedBuf);
}
