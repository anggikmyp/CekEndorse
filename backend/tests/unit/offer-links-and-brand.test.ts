import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { ResolvedOfferLinkRecord } from "@/server/repositories/offer-link.repository";
import type { OfferRecord } from "@/server/repositories/offer.repository";
import { createInMemoryRateLimitStore } from "@/server/security/rate-limit";
import {
  generateOfferLinkToken,
  hashOfferLinkToken,
} from "@/server/security/token";
import {
  getBrandOfferDetailService,
  respondToOfferAsBrandService,
  submitBrandOfferService,
  type BrandOfferServiceDependencies,
} from "@/server/services/brand-offer.service";
import {
  createCreatorOfferLinkService,
  deactivateOfferLinkService,
  resolvePublicOfferLinkService,
  type OfferLinkServiceDependencies,
} from "@/server/services/offer-link.service";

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

const activeLink: ResolvedOfferLinkRecord = {
  id: "66666666-6666-4666-8666-666666666661",
  creatorId: creatorA.id,
  creatorDisplayName: "Sinta Kreator",
  label: "Tautan Utama",
  isActive: true,
  expiresAt: new Date("2027-01-30T00:00:00Z"),
  disabledAt: null,
  createdAt: new Date("2026-12-20T00:00:00Z"),
  updatedAt: new Date("2026-12-20T00:00:00Z"),
};

const brandOfferA: OfferRecord = {
  id: "77777777-7777-4777-8777-777777777771",
  creatorId: creatorA.id,
  brandId: brandA.id,
  offerLinkId: activeLink.id,
  source: "form",
  sourcePlatform: "formulir",
  rawText: "Nama Brand: ValnCo",
  brandName: "ValnCo",
  budgetAmount: 500000,
  budgetCurrency: "IDR",
  status: "replied",
  riskLevel: "low",
  createdAt: new Date("2026-12-20T00:00:00Z"),
  updatedAt: new Date("2026-12-20T00:00:00Z"),
};

describe("Phase B2.2 Creator Offer Links", () => {
  it("generates high-entropy token and stores ONLY SHA-256 hash", async () => {
    const createOfferLink = vi.fn().mockResolvedValue(activeLink);
    const deps: OfferLinkServiceDependencies = {
      createOfferLink,
      listOfferLinksByCreator: vi.fn(),
      findOfferLinkById: vi.fn(),
      findOfferLinkByTokenHash: vi.fn(),
      deactivateOfferLink: vi.fn(),
      generateToken: generateOfferLinkToken,
      rateLimitStore: createInMemoryRateLimitStore(),
    };

    const result = await createCreatorOfferLinkService(
      creatorA,
      { label: "Link Bio IG" },
      deps,
      new Date("2026-12-20T00:00:00Z"),
    );

    expect(result.token.length).toBeGreaterThanOrEqual(40);
    expect(result.sharePath).toBe(`/offer/${result.token}`);
    expect(createOfferLink).toHaveBeenCalledWith(
      expect.objectContaining({
        creatorId: creatorA.id,
        tokenHash: hashOfferLinkToken(result.token),
      }),
    );
    const storedHash = createOfferLink.mock.calls[0]?.[0]?.tokenHash;
    expect(storedHash).not.toBe(result.token);
  });

  it("rejects disabled or expired links on resolve", async () => {
    const disabledLink = { ...activeLink, isActive: false, disabledAt: new Date() };
    const expiredLink = {
      ...activeLink,
      expiresAt: new Date("2026-12-01T00:00:00Z"),
    };

    const deps: OfferLinkServiceDependencies = {
      createOfferLink: vi.fn(),
      listOfferLinksByCreator: vi.fn(),
      findOfferLinkById: vi.fn(),
      findOfferLinkByTokenHash: vi
        .fn()
        .mockResolvedValueOnce(disabledLink)
        .mockResolvedValueOnce(expiredLink),
      deactivateOfferLink: vi.fn(),
      generateToken: generateOfferLinkToken,
      rateLimitStore: createInMemoryRateLimitStore(),
    };

    await expect(
      resolvePublicOfferLinkService(
        "valid-token-value-1234567890",
        "127.0.0.1",
        deps,
        new Date("2026-12-20T00:00:00Z"),
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });

    await expect(
      resolvePublicOfferLinkService(
        "valid-token-value-1234567890",
        "127.0.0.1",
        deps,
        new Date("2026-12-20T00:00:00Z"),
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
  });

  it("allows owner Creator and Admin to deactivate link, denies non-owner Creator & Brand", async () => {
    const deps: OfferLinkServiceDependencies = {
      createOfferLink: vi.fn(),
      listOfferLinksByCreator: vi.fn(),
      findOfferLinkById: vi.fn().mockResolvedValue(activeLink),
      findOfferLinkByTokenHash: vi.fn(),
      deactivateOfferLink: vi.fn().mockResolvedValue({
        ...activeLink,
        isActive: false,
      }),
      generateToken: generateOfferLinkToken,
      rateLimitStore: createInMemoryRateLimitStore(),
    };

    await expect(
      deactivateOfferLinkService(creatorB, activeLink.id, "req-1", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      deactivateOfferLinkService(brandA, activeLink.id, "req-2", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    const byOwner = await deactivateOfferLinkService(
      creatorA,
      activeLink.id,
      "req-3",
      deps,
    );
    expect(byOwner.isActive).toBe(false);

    const byAdmin = await deactivateOfferLinkService(
      adminUser,
      activeLink.id,
      "req-4",
      deps,
    );
    expect(byAdmin.isActive).toBe(false);
  });
});

describe("Phase B2.3 Brand Offer Submission & Portal Isolation", () => {
  function createBrandDeps(
    overrides?: Partial<BrandOfferServiceDependencies>,
  ): BrandOfferServiceDependencies {
    return {
      findOfferLinkByTokenHash: vi.fn().mockResolvedValue(activeLink),
      findBrandOfferByIdempotencyKey: vi.fn().mockResolvedValue(null),
      createOffer: vi.fn().mockResolvedValue({
        ...brandOfferA,
        status: "submitted",
      }),
      listOffersByBrand: vi.fn().mockResolvedValue({ items: [], total: 0 }),
      findOfferById: vi.fn().mockResolvedValue(brandOfferA),
      findOfferMessages: vi.fn().mockResolvedValue([]),
      recordBrandOfferResponse: vi.fn().mockResolvedValue({
        offer: {
          id: brandOfferA.id,
          brandName: brandOfferA.brandName,
          budgetAmount: brandOfferA.budgetAmount,
          budgetCurrency: brandOfferA.budgetCurrency,
          status: "accepted",
          createdAt: brandOfferA.createdAt,
          updatedAt: brandOfferA.updatedAt,
        },
        message: {
          id: "msg-1",
          offerId: brandOfferA.id,
          senderId: brandA.id,
          senderRole: "brand",
          body: "Setuju",
          visibility: "brand_visible",
          brandResponseDecision: "agree",
          createdAt: new Date(),
        },
      }),
      rateLimitStore: createInMemoryRateLimitStore(),
      ...overrides,
    };
  }

  it("connects brand submission strictly to link's creator, blocks creatorId spoofing, and enforces Idempotency-Key", async () => {
    const deps = createBrandDeps();

    // Missing Idempotency-Key rejected
    await expect(
      submitBrandOfferService(
        brandA,
        {
          token: "valid-token-value-1234567890",
          brandName: "ValnCo",
          contentType: "reels",
          contentQuantity: 1,
        },
        null,
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    // Spoofing creatorId rejected
    await expect(
      submitBrandOfferService(
        brandA,
        {
          token: "valid-token-value-1234567890",
          creatorId: creatorB.id,
          brandName: "ValnCo",
          contentType: "reels",
          contentQuantity: 1,
        },
        "idem-key-0001",
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    const created = await submitBrandOfferService(
      brandA,
      {
        token: "valid-token-value-1234567890",
        brandName: "ValnCo",
        contentType: "reels",
        contentQuantity: 1,
        budgetAmount: 500000,
      },
      "idem-key-0002",
      deps,
      new Date("2026-12-20T00:00:00Z"),
    );

    expect(created.deduplicated).toBe(false);
    expect(created.offer.status).toBe("submitted");
    expect(deps.createOffer).toHaveBeenCalledWith(
      expect.objectContaining({
        creatorId: activeLink.creatorId,
        brandId: brandA.id,
        offerLinkId: activeLink.id,
        source: "form",
        idempotencyKey: "idem-key-0002",
      }),
    );

    // Retry with same Idempotency-Key returns deduplicated offer without duplicate insert
    const dedupDeps = createBrandDeps({
      findBrandOfferByIdempotencyKey: vi.fn().mockResolvedValue(created.offer),
    });
    const retry = await submitBrandOfferService(
      brandA,
      {
        token: "valid-token-value-1234567890",
        brandName: "ValnCo",
        contentType: "reels",
        contentQuantity: 1,
        budgetAmount: 500000,
      },
      "idem-key-0002",
      dedupDeps,
    );
    expect(retry.deduplicated).toBe(true);
    expect(dedupDeps.createOffer).not.toHaveBeenCalled();
  });

  it("rejects brand submission when offer link is disabled or expired", async () => {
    const deps = createBrandDeps({
      findOfferLinkByTokenHash: vi
        .fn()
        .mockResolvedValue({ ...activeLink, isActive: false }),
    });

    await expect(
      submitBrandOfferService(
        brandA,
        {
          token: "valid-token-value-1234567890",
          brandName: "ValnCo",
          contentType: "reels",
          contentQuantity: 1,
        },
        "idem-key-0003",
        deps,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
  });

  it("restricts Brand detail to brandVisibleOnly messages and blocks Brand B (IDOR)", async () => {
    const deps = createBrandDeps();

    const detail = await getBrandOfferDetailService(brandA, brandOfferA.id, deps);
    expect(deps.findOfferMessages).toHaveBeenCalledWith(brandOfferA.id, {
      brandVisibleOnly: true,
    });
    expect("rawText" in detail.offer).toBe(false);
    expect("riskLevel" in detail.offer).toBe(false);

    await expect(
      getBrandOfferDetailService(brandB, brandOfferA.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("enforces brand response validation, ownership, and status transitions", async () => {
    const deps = createBrandDeps();

    // negotiate requires message
    await expect(
      respondToOfferAsBrandService(
        brandA,
        brandOfferA.id,
        { decision: "negotiate" },
        "req-1",
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    // Brand B cannot respond to Brand A's offer
    await expect(
      respondToOfferAsBrandService(
        brandB,
        brandOfferA.id,
        { decision: "agree" },
        "req-2",
        deps,
      ),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // Valid agree on 'replied' offer -> accepted
    const res = await respondToOfferAsBrandService(
      brandA,
      brandOfferA.id,
      { decision: "agree" },
      "req-3",
      deps,
    );
    expect(res.offer.status).toBe("accepted");

    // Cannot respond on 'submitted' offer before creator replies
    const submittedDeps = createBrandDeps({
      findOfferById: vi.fn().mockResolvedValue({
        ...brandOfferA,
        status: "submitted",
      }),
    });
    await expect(
      respondToOfferAsBrandService(
        brandA,
        brandOfferA.id,
        { decision: "agree" },
        "req-4",
        submittedDeps,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
  });
});
