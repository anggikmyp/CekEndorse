import { describe, expect, it } from "vitest";
import { apiError, apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { GET as getHealth } from "@/app/api/health/route";

describe("API response helpers and health endpoint", () => {
  it("formats success envelope with x-request-id header", async () => {
    const res = apiSuccess({ hello: "world" }, { requestId: "req-12345678" });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBe("req-12345678");
    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      data: { hello: "world" },
      meta: { requestId: "req-12345678" },
    });
  });

  it("formats error envelope without leaking stack traces", async () => {
    const res = handleRouteError(new Error("db connection string"), "req-87654321");
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json).toEqual({
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan pada server.",
        requestId: "req-87654321",
      },
    });
  });

  it("preserves AppError code and status", async () => {
    const res = handleRouteError(
      new AppError({
        code: "FORBIDDEN",
        message: "Akses ditolak.",
        status: 403,
      }),
      "req-40300000",
    );
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error.code).toBe("FORBIDDEN");
  });

  it("returns 200 ok from GET /api/health", async () => {
    const req = new Request("http://localhost:3000/api/health", {
      headers: { "x-request-id": "health-req-001" },
    });
    const res = await getHealth(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBe("health-req-001");
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data.status).toBe("ok");
    expect(json.data.service).toBe("cekendorse-backend");
  });

  it("supports explicit apiError responses", async () => {
    const res = apiError({
      code: "RATE_LIMITED",
      message: "Terlalu banyak permintaan.",
      status: 429,
      requestId: "req-42900000",
    });
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("RATE_LIMITED");
  });
});
