import { fetchApprovalsList } from "@/features/approvals/services/approvalsApi";
import { fetchCreatorDeals } from "@/features/deals/services/dealsApi";
import {
  fetchActivePublicOfferLink,
  listCreatorOffers,
} from "@/features/offers/services/offerApi";
import { fetchCreatorRateCards } from "@/features/pricing/services/pricingApi";

const PROFILE_EXTRAS_PREFIX = "cekendorse_creator_profile_v1_";
const MOCK_SESSION_KEY = "cekendorse_mock_auth_session";

export const CREATOR_PLATFORM_OPTIONS = [
  "Instagram",
  "TikTok",
  "YouTube",
  "X / Twitter",
  "Lainnya",
];

export const CREATOR_NICHE_SUGGESTIONS = [
  "Lifestyle",
  "Coffee & F&B",
  "Skincare & Beauty",
  "Fashion",
  "Tech & Gadget",
  "Edukonten",
  "Travel",
  "Daily Vlog",
];

function deriveHandle(displayName) {
  const cleaned = String(displayName || "kreator")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  return `@${cleaned || "kreator"}`;
}

function getDefaultProfileExtras(authProfile) {
  const displayName = authProfile?.displayName || "Nadya Pratama";
  const cp = authProfile?.creatorProfile || {};
  const primaryPlatform = cp.primaryPlatform || "Instagram";
  const isDemoNadya =
    authProfile?.isDemo && displayName.toLowerCase().includes("nadya");

  return {
    displayName,
    handle: deriveHandle(displayName),
    bio:
      cp.bio ||
      (isDemoNadya
        ? "Kreator konten lifestyle, ulasan kopi lokal, dan skincare harian yang berfokus pada review autentik untuk audiens muda Indonesia."
        : ""),
    primaryPlatform,
    socialChannels: isDemoNadya
      ? [
          {
            platform: "Instagram",
            handle: "@nadyapratama",
            note: "Platform utama · Reels & Story",
          },
          {
            platform: "TikTok",
            handle: "@nadyapratama.id",
            note: "Short-form review harian",
          },
        ]
      : [
          {
            platform: primaryPlatform,
            handle: deriveHandle(displayName),
            note: "Platform utama",
          },
        ],
    niches: isDemoNadya
      ? ["Lifestyle", "Coffee & F&B", "Skincare & Beauty"]
      : [],
    maxRevisionsDefault:
      typeof cp.maxRevisionsDefault === "number" ? cp.maxRevisionsDefault : 2,
    usageRightsPolicy: cp.usageRightsPolicy || "30 hari organik",
  };
}

export function loadCreatorProfileData(authProfile) {
  const defaults = getDefaultProfileExtras(authProfile);
  if (!authProfile?.id) return defaults;

  try {
    const raw = window.localStorage.getItem(
      `${PROFILE_EXTRAS_PREFIX}${authProfile.id}`,
    );
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    return {
      ...defaults,
      ...saved,
      socialChannels: Array.isArray(saved.socialChannels)
        ? saved.socialChannels
        : defaults.socialChannels,
      niches: Array.isArray(saved.niches) ? saved.niches : defaults.niches,
    };
  } catch {
    return defaults;
  }
}

export async function saveCreatorProfileData(authProfile, nextData) {
  const sanitized = {
    displayName: String(nextData.displayName || "").trim() || "Kreator",
    handle: String(nextData.handle || "").trim() || deriveHandle(nextData.displayName),
    bio: String(nextData.bio || "").trim(),
    primaryPlatform: nextData.primaryPlatform || "Instagram",
    socialChannels: Array.isArray(nextData.socialChannels)
      ? nextData.socialChannels
          .map((ch) => ({
            platform: String(ch.platform || "").trim(),
            handle: String(ch.handle || "").trim(),
            note: String(ch.note || "").trim(),
          }))
          .filter((ch) => ch.platform && ch.handle)
      : [],
    niches: Array.isArray(nextData.niches)
      ? nextData.niches
          .map((n) => String(n || "").trim())
          .filter(Boolean)
      : [],
    maxRevisionsDefault:
      nextData.maxRevisionsDefault === "" ||
      nextData.maxRevisionsDefault === null ||
      nextData.maxRevisionsDefault === undefined
        ? null
        : Math.max(0, Math.min(10, Number(nextData.maxRevisionsDefault) || 0)),
    usageRightsPolicy: String(nextData.usageRightsPolicy || "").trim() || null,
  };

  if (authProfile?.id) {
    try {
      window.localStorage.setItem(
        `${PROFILE_EXTRAS_PREFIX}${authProfile.id}`,
        JSON.stringify(sanitized),
      );
    } catch {
      // Ignore storage quota issues
    }
  }

  // Sync displayName and core creatorProfile fields to mock auth session when active
  try {
    const rawSession = window.localStorage.getItem(MOCK_SESSION_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed && (!authProfile?.id || parsed.id === authProfile.id)) {
        const updatedSession = {
          ...parsed,
          displayName: sanitized.displayName,
          creatorProfile: {
            ...(parsed.creatorProfile || {}),
            bio: sanitized.bio || null,
            primaryPlatform: sanitized.primaryPlatform,
            maxRevisionsDefault: sanitized.maxRevisionsDefault,
            usageRightsPolicy: sanitized.usageRightsPolicy,
          },
        };
        window.localStorage.setItem(
          MOCK_SESSION_KEY,
          JSON.stringify(updatedSession),
        );
      }
    }
  } catch {
    // Ignore storage sync errors
  }

  return sanitized;
}

/**
 * Calculates preference completion percentage using ONLY non-mandatory profile & policy fields.
 * Optional Rate Card is intentionally excluded (PRD UN-08 / FR-05).
 */
export function computeProfileCompletion(profileData) {
  const checks = [
    Boolean(profileData?.displayName?.trim()),
    Boolean(profileData?.bio?.trim()),
    Boolean(profileData?.primaryPlatform?.trim()),
    Array.isArray(profileData?.socialChannels) &&
      profileData.socialChannels.length > 0,
    Array.isArray(profileData?.niches) && profileData.niches.length > 0,
    profileData?.maxRevisionsDefault !== null &&
      profileData?.maxRevisionsDefault !== undefined,
    Boolean(profileData?.usageRightsPolicy?.trim()),
  ];

  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    percent: Math.round((completed / checks.length) * 100),
  };
}

/**
 * Aggregates real Creator workspace summaries from existing services (no fabricated stats).
 */
export async function fetchCreatorProfileOverview({ signal } = {}) {
  const [offersRes, approvalsRes, dealsRes, rateCardsRes, publicLinkRes] =
    await Promise.allSettled([
      listCreatorOffers({ signal }),
      fetchApprovalsList({ signal }),
      fetchCreatorDeals(),
      fetchCreatorRateCards({ signal }),
      fetchActivePublicOfferLink(),
    ]);

  const offers = offersRes.status === "fulfilled" ? offersRes.value : [];
  const approvals = approvalsRes.status === "fulfilled" ? approvalsRes.value : [];
  const deals = dealsRes.status === "fulfilled" ? dealsRes.value : [];
  const rateCards = rateCardsRes.status === "fulfilled" ? rateCardsRes.value : [];
  const publicLink =
    publicLinkRes.status === "fulfilled" ? publicLinkRes.value : null;

  const pendingApprovalsCount = approvals.filter(
    (item) => item.status === "pending" || item.status === "awaiting_approval",
  ).length;

  const activeOrDoneDealsCount = deals.filter(
    (item) =>
      item.status === "deal" ||
      item.status === "selesai" ||
      item.status === "nego",
  ).length;

  return {
    stats: {
      totalOffers: offers.length,
      pendingApprovals: pendingApprovalsCount,
      activeAndDoneDeals: activeOrDoneDealsCount,
    },
    rateCards,
    publicLink,
  };
}
