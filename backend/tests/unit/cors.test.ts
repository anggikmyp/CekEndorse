import { describe, expect, it } from "vitest";
import { parseAllowedOrigins, resolveCorsHeaders } from "@/server/security/cors";

describe("CORS policy for separated React.js frontend", () => {
  it("defaults to local React.js dev origins (Vite 5173 and 3000)", () => {
    expect(parseAllowedOrigins(undefined)).toEqual([
      "http://localhost:5173",
      "http://localhost:3000",
    ]);
  });

  it("parses comma-separated origins and trims trailing slashes", () => {
    const origins = parseAllowedOrigins(
      "http://localhost:5173/, https://app.cekendorse.id/ ",
    );
    expect(origins).toEqual([
      "http://localhost:5173",
      "https://app.cekendorse.id",
    ]);
  });

  it("allows configured React.js frontend origin with credentials", () => {
    const headers = resolveCorsHeaders("http://localhost:5173", [
      "http://localhost:5173",
      "http://localhost:3000",
    ]);
    expect(headers["Access-Control-Allow-Origin"]).toBe("http://localhost:5173");
    expect(headers["Access-Control-Allow-Credentials"]).toBe("true");
    expect(headers.Vary).toBe("Origin");
  });

  it("omits Allow-Origin for untrusted origins", () => {
    const headers = resolveCorsHeaders("https://evil.example.com", [
      "http://localhost:5173",
    ]);
    expect(headers["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(headers.Vary).toBe("Origin");
  });
});
