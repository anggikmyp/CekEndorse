export const USER_ROLES = ["creator", "brand", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ["active", "disabled"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const VERIFICATION_STATUSES = [
  "unverified",
  "pending",
  "verified",
  "rejected",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const OFFER_SOURCES = ["paste", "form"] as const;
export type OfferSource = (typeof OFFER_SOURCES)[number];

export const OFFER_STATUSES = [
  "submitted",
  "under_review",
  "replied",
  "negotiating",
  "accepted",
  "rejected",
  "cancelled",
  "deal_active",
  "completed",
] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const DEAL_STATUSES = [
  "negotiating",
  "accepted",
  "deal_active",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const BRAND_RESPONSES = ["agree", "negotiate", "reject"] as const;
export type BrandResponse = (typeof BRAND_RESPONSES)[number];

export const APPROVAL_STATUSES = [
  "awaiting_approval",
  "approved",
  "rejected",
  "expired",
  "executing",
  "succeeded",
  "failed",
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const TOOL_TIERS = [0, 1, 2] as const;
export type ToolTier = (typeof TOOL_TIERS)[number];
