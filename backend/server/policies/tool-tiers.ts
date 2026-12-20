import "server-only";
import type { ToolTier } from "@/types/domain";

/**
 * Backend-owned tool tier policy (PRD Section 9.2 & Architecture Section 18.6).
 * The AI model can NEVER set or override a tool's tier.
 *
 * Tier 0: Read-only or deterministic calculation (auto-allowed within user scope).
 * Tier 1: Mutates application data (requires explicit creator approval).
 * Tier 2: External or consequential action (requires explicit creator approval with preview).
 */
export const TOOL_TIER_POLICY = {
  extract_offer: { tier: 0, requiresApproval: false },
  check_risk: { tier: 0, requiresApproval: false },
  calculate_price: { tier: 0, requiresApproval: false },
  check_schedule: { tier: 0, requiresApproval: false },
  draft_reply: { tier: 0, requiresApproval: false },
  save_deal: { tier: 1, requiresApproval: true },
  create_reminder: { tier: 1, requiresApproval: true },
  send_email: { tier: 2, requiresApproval: true },
} as const satisfies Record<
  string,
  { tier: ToolTier; requiresApproval: boolean }
>;

export type AllowedToolName = keyof typeof TOOL_TIER_POLICY;

export function isAllowedTool(name: string): name is AllowedToolName {
  return Object.prototype.hasOwnProperty.call(TOOL_TIER_POLICY, name);
}

export function getToolPolicy(name: AllowedToolName) {
  return TOOL_TIER_POLICY[name];
}
