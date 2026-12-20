import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { OfferRecord } from "@/server/repositories/offer.repository";
import { createInMemoryRateLimitStore } from "@/server/security/rate-limit";
import {
  createCreatorOfferService,
  deleteCreatorOfferService,
  getCreatorOfferDetailService,
  listCreatorOffersService,
  updateCreatorOfferService,
  type OfferServiceDependencies,
} from "@/server/services/offer.service";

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

const sampleOfferA: OfferRecord = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  creatorId: creatorA.id,
  brandId: null,
  offerLinkId: null,
  source: "paste",
  sourcePlatform: "Instagram DM",
  rawText: "Halo kak mau endorse 1 Reels Rp500.000",
  brandName: null,
  budgetAmount: null,
  budgetCurrency: "IDR",
  status: "submitted",
  riskLevel: null,
  createdAt: new Date("2026-12-20T10:00:00Z"),
  updatedAt: new Date("2026-12-20T10:00:00Z"),
};

function createMockDeps(): OfferServiceDependencies {
  return {
    createOffer: vi.fn().mockResolvedValue(sampleOfferA),
    listOffersByCreator: vi
      .fn()
      .mockResolvedValue({ items: [sampleOfferA], total: 1 }),
    findOfferById: vi.fn().mockResolvedValue(sampleOfferA),
    findOfferMessages: vi.fn().mockResolvedValue([]),
    findLatestOfferAnalysis: vi.fn().mockResolvedValue(null),
    updateCreatorOwnedOffer: vi.fn().mockResolvedValue({
      ...sampleOfferA,
      brandName: "Kilau Skincare",
      budgetAmount: 500000,
    }),
    deleteCreatorOwnedOffer: vi.fn().mockResolvedValue(true),
    rateLimitStore: createInMemoryRateLimitStore(),
  };
}

describe("Phase B2.1 Creator Offer Intake & Management", () => {
  it("creates offer with status submitted and creatorId from session", async () => {
    const deps = createMockDeps();
    const result = await createCreatorOfferService(
      creatorA,
      {
        rawText: "Halo kak, kami mau endorse 1 Reels Rp500.000",
        sourcePlatform: "Instagram DM",
      },
      deps,
    );

    expect(result.status).toBe("submitted");
    expect(deps.createOffer).toHaveBeenCalledWith(
      expect.objectContaining({
        creatorId: creatorA.id,
        source: "paste",
        sourcePlatform: "Instagram DM",
      }),
    );
  });

  it("rejects empty text, text > 4,000 chars, and creatorId spoofing", async () => {
    const deps = createMockDeps();

    await expect(
      createCreatorOfferService(creatorA, { rawText: "   " }, deps),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    await expect(
      createCreatorOfferService(
        creatorA,
        { rawText: "a".repeat(4001) },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    await expect(
      createCreatorOfferService(
        creatorA,
        { rawText: "Valid text", creatorId: creatorB.id },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });

  it("enforces intake rate limit after 30 requests per window", async () => {
    const deps = createMockDeps();
    for (let i = 0; i < 30; i += 1) {
      await createCreatorOfferService(creatorA, { rawText: `Offer #${i}` }, deps);
    }

    await expect(
      createCreatorOfferService(creatorA, { rawText: "Offer #31" }, deps),
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
  });

  it("returns paginated offers scoped to the authenticated creator", async () => {
    const deps = createMockDeps();
    const res = await listCreatorOffersService(
      creatorA,
      { page: "1", limit: "20", sortOrder: "desc" },
      deps,
    );

    expect(res.items).toHaveLength(1);
    expect(res.pagination.total).toBe(1);
    expect(deps.listOffersByCreator).toHaveBeenCalledWith(
      expect.objectContaining({ creatorId: creatorA.id }),
    );
  });

  it("blocks IDOR: Creator B cannot read, update, or delete Creator A's offer", async () => {
    const deps = createMockDeps();

    await expect(
      getCreatorOfferDetailService(creatorB, sampleOfferA.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      updateCreatorOfferService(
        creatorB,
        sampleOfferA.id,
        { brandName: "Hijacked" },
        deps,
      ),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      deleteCreatorOfferService(creatorB, sampleOfferA.id, "req-1", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("blocks Brand role from creating or mutating creator offers", async () => {
    const deps = createMockDeps();
    await expect(
      createCreatorOfferService(brandA, { rawText: "Offer text" }, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("allows Creator A to correct fields, clear rawText, and delete own offer", async () => {
    const deps = createMockDeps();
    const updated = await updateCreatorOfferService(
      creatorA,
      sampleOfferA.id,
      { brandName: "Kilau Skincare", budgetAmount: 500000, clearRawText: true },
      deps,
    );
    expect(updated.brandName).toBe("Kilau Skincare");
    expect(deps.updateCreatorOwnedOffer).toHaveBeenCalledWith(
      sampleOfferA.id,
      creatorA.id,
      expect.objectContaining({ rawText: null }),
    );

    const deleted = await deleteCreatorOfferService(
      creatorA,
      sampleOfferA.id,
      "req-del-1",
      deps,
    );
    expect(deleted).toEqual({ id: sampleOfferA.id, deleted: true });
  });
});
