import { describe, expect, it } from "vitest";
import { sanitizeLogMetadata } from "@/server/security/logger";

describe("structured logger sanitization", () => {
  it("redacts sensitive keys and private content fields", () => {
    const sanitized = sanitizeLogMetadata({
      requestId: "req-12345678",
      password: "super-secret-password",
      apiKey: "sk-or-12345",
      service_role: "eyJ...",
      offerText: "Halo kak mau endorse",
      nested: {
        authorization: "Bearer xyz",
        safeField: "ok",
      },
    }) as Record<string, unknown>;

    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.apiKey).toBe("[REDACTED]");
    expect(sanitized.service_role).toBe("[REDACTED]");
    expect(sanitized.offerText).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).authorization).toBe(
      "[REDACTED]",
    );
    expect((sanitized.nested as Record<string, unknown>).safeField).toBe("ok");
  });

  it("redacts inline email addresses and Indonesian phone numbers", () => {
    const sanitized = sanitizeLogMetadata(
      "Hubungi brand@toko.id atau WA 0812-3456-7890 / +6281398765432",
    );
    expect(sanitized).toBe(
      "Hubungi [REDACTED_EMAIL] atau WA [REDACTED_PHONE] / [REDACTED_PHONE]",
    );
  });
});
