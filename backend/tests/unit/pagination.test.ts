import { describe, expect, it } from "vitest";
import {
  buildPaginationMeta,
  createListQuerySchema,
  getOffset,
  paginationQuerySchema,
} from "@/lib/validations/pagination";

describe("pagination conventions", () => {
  it("applies default page, limit, and sortOrder", () => {
    const parsed = paginationQuerySchema.parse({});
    expect(parsed).toEqual({ page: 1, limit: 20, sortOrder: "desc" });
  });

  it("rejects limit above 100", () => {
    expect(() => paginationQuerySchema.parse({ limit: 101 })).toThrow();
  });

  it("computes pagination metadata and offset accurately", () => {
    expect(getOffset(3, 20)).toBe(40);
    expect(buildPaginationMeta(2, 20, 45)).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it("validates custom sortBy allowlist", () => {
    const schema = createListQuerySchema(["createdAt", "status"], "createdAt");
    expect(schema.parse({ sortBy: "status" }).sortBy).toBe("status");
    expect(() => schema.parse({ sortBy: "unknownColumn" })).toThrow();
  });
});
