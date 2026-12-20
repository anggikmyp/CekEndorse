import { describe, expect, it } from "vitest";
import { getToolPolicy, isAllowedTool } from "@/server/policies/tool-tiers";

describe("backend tool tier registry", () => {
  it("enforces approval for Tier 1 and Tier 2 tools", () => {
    expect(getToolPolicy("save_deal")).toEqual({ tier: 1, requiresApproval: true });
    expect(getToolPolicy("create_reminder")).toEqual({ tier: 1, requiresApproval: true });
    expect(getToolPolicy("send_email")).toEqual({ tier: 2, requiresApproval: true });
  });

  it("keeps read/compute tools at Tier 0", () => {
    expect(getToolPolicy("extract_offer").tier).toBe(0);
    expect(getToolPolicy("calculate_price").tier).toBe(0);
    expect(getToolPolicy("check_risk").tier).toBe(0);
    expect(getToolPolicy("check_schedule").tier).toBe(0);
  });

  it("rejects unknown or account-deletion tools from allowlist", () => {
    expect(isAllowedTool("delete_account")).toBe(false);
    expect(isAllowedTool("run_sql")).toBe(false);
    expect(isAllowedTool("open_url")).toBe(false);
  });
});
