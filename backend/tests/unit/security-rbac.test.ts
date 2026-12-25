import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/api/response";
import {
  assertCanAccessOfferAnalysis,
  assertCanAccessRateCard,
  assertCanDecideApproval,
  assertCanMutateOfferAsCreator,
  assertCanReadAdminMetadata,
  assertCanReadCreatorAgentLogs,
  assertCanReadMessage,
  assertCanReadOffer,
  assertNoSelfPrivilegeEscalation,
  assertPublicRegistrationRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  FORBIDDEN_ADMIN_PRIVATE_FIELDS,
  projectAdminAccountMetadata,
  projectAdminAgentLogMetadata,
} from "@/server/repositories/admin-metadata.repository";
import {
  registerBrandAccount,
  registerCreatorAccount,
  registerPublicAccount,
} from "@/server/services/auth.service";

const creatorA: AuthenticatedActor = {
  id: "11111111-1111-4111-8111-111111111111",
  role: "creator",
  status: "active",
  isDemo: false,
};

const creatorB: AuthenticatedActor = {
  id: "22222222-2222-4222-8222-222222222222",
  role: "creator",
  status: "active",
  isDemo: false,
};

const brandA: AuthenticatedActor = {
  id: "33333333-3333-4333-8333-333333333333",
  role: "brand",
  status: "active",
  isDemo: false,
};

const brandB: AuthenticatedActor = {
  id: "44444444-4444-4444-8444-444444444444",
  role: "brand",
  status: "active",
  isDemo: false,
};

const adminUser: AuthenticatedActor = {
  id: "55555555-5555-4555-8555-555555555555",
  role: "admin",
  status: "active",
  isDemo: false,
};

const disabledCreator: AuthenticatedActor = {
  id: "66666666-6666-4666-8666-666666666666",
  role: "creator",
  status: "disabled",
  isDemo: false,
};

const offerOfCreatorAFromBrandA = {
  id: "offer-a1",
  creatorId: creatorA.id,
  brandId: brandA.id,
};

const offerOfCreatorBFromBrandB = {
  id: "offer-b1",
  creatorId: creatorB.id,
  brandId: brandB.id,
};

describe("Phase B1.4 Security Test Matrix (RBAC, Ownership, IDOR, Privilege Escalation)", () => {
  it("1. Creator A can read and mutate Creator A data", () => {
    expect(() =>
      assertCanReadOffer(creatorA, offerOfCreatorAFromBrandA),
    ).not.toThrow();
    expect(() =>
      assertCanMutateOfferAsCreator(creatorA, offerOfCreatorAFromBrandA),
    ).not.toThrow();
    expect(() =>
      assertCanAccessRateCard(creatorA, { id: "rc-a", creatorId: creatorA.id }),
    ).not.toThrow();
    expect(() =>
      assertCanAccessOfferAnalysis(creatorA, {
        id: "an-a",
        creatorId: creatorA.id,
      }),
    ).not.toThrow();
    expect(() =>
      assertCanReadCreatorAgentLogs(creatorA, creatorA.id),
    ).not.toThrow();
    expect(() =>
      assertCanDecideApproval(creatorA, { id: "ap-a", creatorId: creatorA.id }),
    ).not.toThrow();
  });

  it("2. Creator A is denied reading/mutating Creator B data (IDOR)", () => {
    expect(() =>
      assertCanReadOffer(creatorA, offerOfCreatorBFromBrandB),
    ).toThrow(AppError);
    expect(() =>
      assertCanMutateOfferAsCreator(creatorA, offerOfCreatorBFromBrandB),
    ).toThrow(AppError);
    expect(() =>
      assertCanAccessRateCard(creatorA, { id: "rc-b", creatorId: creatorB.id }),
    ).toThrow(AppError);
    expect(() =>
      assertCanReadCreatorAgentLogs(creatorA, creatorB.id),
    ).toThrow(AppError);
    expect(() =>
      assertCanDecideApproval(creatorA, { id: "ap-b", creatorId: creatorB.id }),
    ).toThrow(AppError);
  });

  it("3. Brand A can read Brand A offer and approved brand_visible reply", () => {
    expect(() =>
      assertCanReadOffer(brandA, offerOfCreatorAFromBrandA),
    ).not.toThrow();
    expect(() =>
      assertCanReadMessage(
        brandA,
        {
          id: "msg-visible",
          offerId: offerOfCreatorAFromBrandA.id,
          visibility: "brand_visible",
        },
        offerOfCreatorAFromBrandA,
      ),
    ).not.toThrow();
  });

  it("4. Brand A is denied reading Brand B offer and messages", () => {
    expect(() =>
      assertCanReadOffer(brandA, offerOfCreatorBFromBrandB),
    ).toThrow(AppError);
    expect(() =>
      assertCanReadMessage(
        brandA,
        {
          id: "msg-b",
          offerId: offerOfCreatorBFromBrandB.id,
          visibility: "brand_visible",
        },
        offerOfCreatorBFromBrandB,
      ),
    ).toThrow(AppError);
  });

  it("5. Brand is strictly denied rate cards, internal drafts, analyses, approvals, and agent logs", () => {
    expect(() =>
      assertCanAccessRateCard(brandA, { id: "rc-a", creatorId: creatorA.id }),
    ).toThrow(AppError);
    expect(() =>
      assertCanAccessOfferAnalysis(brandA, {
        id: "an-a",
        creatorId: creatorA.id,
      }),
    ).toThrow(AppError);
    expect(() =>
      assertCanReadMessage(
        brandA,
        {
          id: "msg-draft",
          offerId: offerOfCreatorAFromBrandA.id,
          visibility: "internal_draft",
        },
        offerOfCreatorAFromBrandA,
      ),
    ).toThrow(AppError);
    expect(() =>
      assertCanReadCreatorAgentLogs(brandA, creatorA.id),
    ).toThrow(AppError);
    expect(() =>
      assertCanDecideApproval(brandA, { id: "ap-a", creatorId: creatorA.id }),
    ).toThrow(AppError);
  });

  it("6. Admin is denied private content and only receives metadata-only projections", () => {
    expect(() => assertCanReadAdminMetadata(adminUser)).not.toThrow();
    expect(() =>
      assertCanReadOffer(adminUser, offerOfCreatorAFromBrandA),
    ).toThrow(AppError);
    expect(() =>
      assertCanAccessRateCard(adminUser, { id: "rc-a", creatorId: creatorA.id }),
    ).toThrow(AppError);
    expect(() =>
      assertCanReadMessage(
        adminUser,
        {
          id: "msg-visible",
          offerId: offerOfCreatorAFromBrandA.id,
          visibility: "brand_visible",
        },
        offerOfCreatorAFromBrandA,
      ),
    ).toThrow(AppError);
    expect(() =>
      assertCanDecideApproval(adminUser, { id: "ap-a", creatorId: creatorA.id }),
    ).toThrow(AppError);

    const accountMeta = projectAdminAccountMetadata({
      id: creatorA.id,
      role: "creator",
      status: "active",
      isDemo: true,
      createdAt: new Date("2026-12-20T00:00:00Z"),
      updatedAt: new Date("2026-12-20T00:00:00Z"),
      rawText: "SECRET OFFER BODY",
      baseRate: 500000,
    });

    const logMeta = projectAdminAgentLogMetadata({
      id: "evt-1",
      runId: "run-1",
      toolName: "extract_offer",
      toolTier: 0,
      status: "succeeded",
      riskLevel: "low",
      errorCode: null,
      createdAt: new Date("2026-12-20T00:00:00Z"),
      safeInputSummary: "PRIVATE SUMMARY",
      payloadSnapshot: { email: "secret@example.com" },
      draftReply: "SECRET DRAFT",
    });

    for (const forbiddenKey of FORBIDDEN_ADMIN_PRIVATE_FIELDS) {
      expect(Object.prototype.hasOwnProperty.call(accountMeta, forbiddenKey)).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(logMeta, forbiddenKey)).toBe(false);
    }
  });

  it("7. Anonymous user is denied all private data with 401 UNAUTHORIZED", () => {
    for (const fn of [
      () => assertCanReadOffer(null, offerOfCreatorAFromBrandA),
      () => assertCanAccessRateCard(null, { id: "rc-a", creatorId: creatorA.id }),
      () => assertCanReadAdminMetadata(undefined),
    ]) {
      try {
        fn();
        expect.fail("Expected UNAUTHORIZED error");
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).status).toBe(401);
        expect((err as AppError).code).toBe("UNAUTHORIZED");
      }
    }
  });

  it("8. Disabled account is denied protected actions with 403 FORBIDDEN", () => {
    try {
      assertCanReadOffer(disabledCreator, {
        id: "offer-disabled",
        creatorId: disabledCreator.id,
        brandId: null,
      });
      expect.fail("Expected FORBIDDEN error for disabled account");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).status).toBe(403);
      expect((err as AppError).code).toBe("FORBIDDEN");
    }
  });

  it("9 & 10. Privilege escalation: blocks public admin registration and self role/status update", async () => {
    expect(() => assertPublicRegistrationRole("admin")).toThrow(AppError);
    expect(() =>
      assertNoSelfPrivilegeEscalation({ displayName: "Hack", role: "admin" }),
    ).toThrow(AppError);
    expect(() =>
      assertNoSelfPrivilegeEscalation({ verificationStatus: "verified" }),
    ).toThrow(AppError);

    const createAuthUser = vi.fn();
    await expect(
      registerPublicAccount(
        {
          email: "attacker@example.com",
          password: "Password123!",
          displayName: "Attacker",
          accountType: "admin",
        },
        {
          createAuthUser,
          deleteAuthUser: vi.fn(),
          createCreatorProfile: vi.fn(),
          createBrandProfile: vi.fn(),
        },
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    expect(createAuthUser).not.toHaveBeenCalled();
  });

  it("registers brand without displayName or accountType and rolls back auth user on DB failure", async () => {
    const deleteAuthUser = vi.fn().mockResolvedValue(undefined);
    const createBrandProfile = vi
      .fn()
      .mockRejectedValueOnce(new Error("DB write error"));

    await expect(
      registerBrandAccount(
        {
          email: "brand@example.com",
          password: "Password123!",
          brandName: "Kilau Skincare",
          businessCategory: "Skincare & Beauty",
        },
        {
          createAuthUser: vi.fn().mockResolvedValue({ id: "user-uuid-1" }),
          deleteAuthUser,
          createCreatorProfile: vi.fn(),
          createBrandProfile,
        },
      ),
    ).rejects.toThrow("DB write error");

    expect(createBrandProfile).toHaveBeenCalledWith({
      userId: "user-uuid-1",
      displayName: "Kilau Skincare",
      brandName: "Kilau Skincare",
      businessCategory: "Skincare & Beauty",
      contactEmail: "brand@example.com",
    });
    expect(deleteAuthUser).toHaveBeenCalledWith("user-uuid-1");
  });

  it("supports optional businessCategory, rejects invalid category/displayName on brand registration, and allows creator without accountType", async () => {
    const createAuthUser = vi.fn().mockResolvedValue({ id: "user-uuid-2" });
    const createBrandProfile = vi.fn().mockResolvedValue({
      id: "user-uuid-2",
      displayName: "ValnCo",
      role: "brand",
      status: "active",
      isDemo: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      creatorProfile: null,
      brandProfile: {
        brandName: "ValnCo",
        businessCategory: null,
        contactEmail: "brand-no-cat@example.com",
        verificationStatus: "unverified",
      },
    });
    const createCreatorProfile = vi.fn().mockResolvedValue({
      id: "user-uuid-2",
      displayName: "Sinta",
      role: "creator",
      status: "active",
      isDemo: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      creatorProfile: {
        bio: null,
        primaryPlatform: "TikTok",
        maxRevisionsDefault: null,
        usageRightsPolicy: null,
      },
      brandProfile: null,
    });

    // Omitting businessCategory succeeds (backwards-compatible with frontend)
    const brandWithoutCat = await registerBrandAccount(
      {
        email: "brand-no-cat@example.com",
        password: "Password123!",
        brandName: "ValnCo",
      },
      {
        createAuthUser,
        deleteAuthUser: vi.fn(),
        createCreatorProfile,
        createBrandProfile,
      },
    );
    expect(brandWithoutCat.profile.role).toBe("brand");
    expect(createBrandProfile).toHaveBeenCalledWith({
      userId: "user-uuid-2",
      displayName: "ValnCo",
      brandName: "ValnCo",
      businessCategory: undefined,
      contactEmail: "brand-no-cat@example.com",
    });

    // Invalid 1-char businessCategory rejected
    await expect(
      registerBrandAccount(
        {
          email: "brand-bad-cat@example.com",
          password: "Password123!",
          brandName: "ValnCo",
          businessCategory: "x",
        },
        {
          createAuthUser,
          deleteAuthUser: vi.fn(),
          createCreatorProfile,
          createBrandProfile: vi.fn(),
        },
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    // displayName rejected on brand registration
    await expect(
      registerBrandAccount(
        {
          email: "brand2@example.com",
          password: "Password123!",
          displayName: "Should Be Rejected",
          brandName: "ValnCo",
          businessCategory: "Skincare & Beauty",
        },
        {
          createAuthUser,
          deleteAuthUser: vi.fn(),
          createCreatorProfile,
          createBrandProfile: vi.fn(),
        },
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    const created = await registerCreatorAccount(
      {
        email: "sinta@example.com",
        password: "Password123!",
        displayName: "Sinta",
        primaryPlatform: "TikTok",
      },
      {
        createAuthUser,
        deleteAuthUser: vi.fn(),
        createCreatorProfile,
        createBrandProfile: vi.fn(),
      },
    );

    expect(created.profile.role).toBe("creator");
    expect(createCreatorProfile).toHaveBeenCalledWith({
      userId: "user-uuid-2",
      displayName: "Sinta",
      primaryPlatform: "TikTok",
    });
  });
});
