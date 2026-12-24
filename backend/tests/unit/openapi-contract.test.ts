import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import YAML from "yaml";

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

describe("OpenAPI 3.1 contract validation", () => {
  const specPath = path.resolve(process.cwd(), "../docs/openapi.yaml");
  const raw = readFileSync(specPath, "utf8");
  const doc = YAML.parse(raw) as {
    openapi: string;
    paths: Record<string, Record<string, Record<string, unknown>>>;
    components?: { schemas?: Record<string, unknown> };
  };

  it("uses OpenAPI 3.1.0", () => {
    expect(doc.openapi).toBe("3.1.0");
  });

  it("defines allowed roles and ownership rules for every operation", () => {
    const operations: string[] = [];

    for (const [route, pathItem] of Object.entries(doc.paths)) {
      for (const method of HTTP_METHODS) {
        const op = pathItem[method];
        if (!op) continue;
        operations.push(`${method.toUpperCase()} ${route}`);
        expect(
          Array.isArray(op["x-allowed-roles"]) &&
            (op["x-allowed-roles"] as unknown[]).length > 0,
          `Missing x-allowed-roles on ${method.toUpperCase()} ${route}`,
        ).toBe(true);
        expect(
          typeof op["x-ownership-rule"] === "string" &&
            (op["x-ownership-rule"] as string).length > 0,
          `Missing x-ownership-rule on ${method.toUpperCase()} ${route}`,
        ).toBe(true);
      }
    }

    expect(operations.length).toBeGreaterThanOrEqual(15);
  });

  it("defines creator approval creation contract", () => {
    const post = doc.paths["/api/approvals"]?.post;

    expect(post).toBeDefined();
    expect(post?.["x-allowed-roles"]).toEqual(["creator"]);

    const params = post?.parameters as Array<{ $ref?: string }> | undefined;
    expect(
      params?.some((p) => p.$ref?.includes("IdempotencyKeyHeader")),
    ).toBe(true);

    const requestBody = post?.requestBody as
      | {
          content?: {
            "application/json"?: {
              schema?: { $ref?: string };
            };
          };
        }
      | undefined;
    expect(requestBody?.content?.["application/json"]?.schema?.$ref).toBe(
      "#/components/schemas/CreateApprovalRequest",
    );
  });

  it("defines dedicated creator and brand registration endpoints without accountType", () => {
    expect(doc.paths["/api/auth/register/creator"]?.post).toBeDefined();
    expect(doc.paths["/api/auth/register/brand"]?.post).toBeDefined();
  });

  it("requires Idempotency-Key on approval execution and brand offer submission", () => {
    const executeParams = doc.paths["/api/approvals/{id}/execute"]?.parameters as
      | Array<{ $ref?: string }>
      | undefined;
    expect(
      executeParams?.some((p) => p.$ref?.includes("IdempotencyKeyHeader")),
    ).toBe(true);

    const brandSubmitParams = doc.paths["/api/brand/offers"]?.post
      ?.parameters as Array<{ $ref?: string }> | undefined;
    expect(
      brandSubmitParams?.some((p) => p.$ref?.includes("IdempotencyKeyHeader")),
    ).toBe(true);
  });
});
