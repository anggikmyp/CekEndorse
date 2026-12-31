import { describe, expect, it } from "vitest";
import {
  getAllowedTestRecipients,
  getGeminiFallbackModels,
  getOpenRouterFallbackModels,
  parsePublicEnv,
  parseServerEnv,
  requireServerEnvVar,
} from "@/lib/env";

describe("env validation", () => {
  it("parses valid public env defaults", () => {
    const env = parsePublicEnv({});
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3001");
  });

  it("rejects invalid NEXT_PUBLIC_APP_URL", () => {
    expect(() =>
      parsePublicEnv({ NEXT_PUBLIC_APP_URL: "not-a-url" }),
    ).toThrow(/Invalid public environment variables/);
  });

  it("parses server env defaults and enforces AI_MAX_TOOL_CALLS <= 6", () => {
    const env = parseServerEnv({ APP_ENV: "test" });
    expect(env.APP_ENV).toBe("test");
    expect(env.AI_MAX_TOOL_CALLS).toBe(6);

    expect(() =>
      parseServerEnv({ AI_MAX_TOOL_CALLS: "12" }),
    ).toThrow(/Invalid server environment variables/);
  });

  it("throws when a required server env variable is missing", () => {
    expect(() => requireServerEnvVar("DATABASE_URL", {})).toThrow(
      /Missing required server environment variable: DATABASE_URL/,
    );
  });

  it("normalizes EMAIL_TEST_RECIPIENTS allowlist", () => {
    const recipients = getAllowedTestRecipients({
      EMAIL_TEST_RECIPIENTS: " Test@Example.com, qa@cekendorse.app , ",
    });
    expect(recipients).toEqual(["test@example.com", "qa@cekendorse.app"]);
  });

  it("parses OPENROUTER_FALLBACK_MODELS into a clean model list", () => {
    expect(getOpenRouterFallbackModels({})).toEqual([]);
    expect(
      getOpenRouterFallbackModels({
        OPENROUTER_FALLBACK_MODELS:
          " google/gemini-2.5-flash , openrouter/free , ",
      }),
    ).toEqual(["google/gemini-2.5-flash", "openrouter/free"]);
  });

  it("parses AI_PROVIDER and GEMINI_FALLBACK_MODELS and rejects unsupported providers", () => {
    expect(parseServerEnv({}).AI_PROVIDER).toBe("openrouter");
    expect(parseServerEnv({ AI_PROVIDER: "gemini" }).AI_PROVIDER).toBe(
      "gemini",
    );
    expect(() => parseServerEnv({ AI_PROVIDER: "anthropic" })).toThrow(
      /Invalid server environment variables/,
    );

    expect(
      getGeminiFallbackModels({
        GEMINI_FALLBACK_MODELS: " gemini-2.5-flash-lite , gemini-2.0-flash , ",
      }),
    ).toEqual(["gemini-2.5-flash-lite", "gemini-2.0-flash"]);
  });
});
