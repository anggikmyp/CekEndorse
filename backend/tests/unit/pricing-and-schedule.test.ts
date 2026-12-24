import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import {
  calculateCreatorPriceService,
  checkCreatorScheduleService,
  type PricingServiceDependencies,
} from "@/server/services/pricing.service";
import {
  calculateDeterministicPrice,
  DEFAULT_REFERENCE_RATES_IDR,
  inferUsageRightsTierFromText,
} from "@/server/tools/calculate-price";
import {
  evaluateScheduleConflicts,
  parseScheduleDateString,
} from "@/server/tools/check-schedule";

const creatorA: AuthenticatedActor = {
  id: "11111111-1111-4111-8111-111111111111",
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

describe("Phase B5.1 Deterministic Pricing Engine (PRD 9.3, FR-05, FR-06)", () => {
  it("produces identical outputs for identical inputs and follows PRD 9.3 formula exactly", () => {
    const input = {
      contentItems: [
        { type: "reels" as const, quantity: 1 },
        { type: "story" as const, quantity: 2 },
      ],
      difficultyFactor: 0.2,
      usageRightsFee: 200_000,
      exclusivityFee: 100_000,
      requestedRevisions: 4,
      includedRevisions: 2,
      extraRevisionFeePerUnit: 50_000,
      offeredBudget: 500_000,
    };

    const rateCards = {
      reels: { baseRate: 450_000, minimumPrice: 350_000 },
      story: { baseRate: 150_000, minimumPrice: 100_000 },
    };

    const run1 = calculateDeterministicPrice(input, rateCards);
    const run2 = calculateDeterministicPrice(input, rateCards);
    expect(run1).toEqual(run2);

    // Base = 450k + 300k = 750k
    // Difficulty (+20%) = 150k -> 900k
    // Usage rights = 200k, Exclusivity = 100k, Extra revisions (4-2)*50k = 100k
    // Total = 1,300,000
    expect(run1.breakdown.contentBaseTotal).toBe(750_000);
    expect(run1.breakdown.difficultyTotal).toBe(150_000);
    expect(run1.breakdown.extraRevisionsCount).toBe(2);
    expect(run1.breakdown.extraRevisionFeeTotal).toBe(100_000);
    expect(run1.suggestedPrice).toBe(1_300_000);
    expect(run1.comparison.status).toBe("below_suggested");
    expect(run1.usedDefaultReferenceRates).toBe(false);
  });

  it("works without saved rate card using labeled default reference rates and supports per-offer custom rates", () => {
    const defaultResult = calculateDeterministicPrice({
      contentItems: [{ type: "reels", quantity: 1 }],
    });
    expect(defaultResult.suggestedPrice).toBe(DEFAULT_REFERENCE_RATES_IDR.reels);
    expect(defaultResult.usedDefaultReferenceRates).toBe(true);
    expect(defaultResult.rateDisclaimer).toContain("perkiraan, bukan patokan pasar");

    const customResult = calculateDeterministicPrice({
      contentItems: [{ type: "reels", quantity: 2, customUnitRate: 600_000 }],
    });
    expect(customResult.suggestedPrice).toBe(1_200_000);
    expect(customResult.usedDefaultReferenceRates).toBe(false);
    expect(customResult.breakdown.items[0]?.rateSource).toBe("custom_offer");
  });

  it("enforces minimumPrice floor when calculated subtotal is lower", () => {
    const result = calculateDeterministicPrice({
      contentItems: [{ type: "story", quantity: 1, customUnitRate: 100_000 }],
      minimumPrice: 250_000,
    });
    expect(result.subtotalBeforeMinimum).toBe(100_000);
    expect(result.minimumPriceApplied).toBe(true);
    expect(result.suggestedPrice).toBe(250_000);
  });

  it("rejects invalid inputs and blocks non-creator roles via service", async () => {
    expect(() =>
      calculateDeterministicPrice({
        contentItems: [],
      }),
    ).toThrow();

    expect(inferUsageRightsTierFromText("hak pakai iklan tanpa batas")).toBe(
      "perpetual",
    );

    const deps: PricingServiceDependencies = {
      listRateCardsByCreator: vi.fn().mockResolvedValue([]),
      upsertCreatorRateCard: vi.fn(),
      deleteCreatorRateCard: vi.fn(),
      listEventsByCreator: vi.fn().mockResolvedValue([]),
      createCreatorEvent: vi.fn(),
    };

    await expect(
      calculateCreatorPriceService(brandA, {
        contentItems: [{ type: "reels", quantity: 1 }],
      }, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });
});

describe("Phase B5.2 Schedule Conflict Check (FR-07)", () => {
  it("parses Indonesian and ISO dates and detects same-day conflicts in Asia/Jakarta", () => {
    expect(parseScheduleDateString("28 Desember 2026")).toBe("2026-12-28");
    expect(parseScheduleDateString("28/12/2026")).toBe("2026-12-28");

    const check = evaluateScheduleConflicts({
      requestedDate: "28 Desember 2026",
      existingEvents: [
        {
          id: "evt-1",
          title: "Tayang Reels Brand X",
          eventType: "publish",
          startsAt: new Date("2026-12-28T10:00:00+07:00"),
        },
        {
          id: "evt-2",
          title: "Deadline Brief Brand Y",
          eventType: "deadline",
          startsAt: new Date("2026-12-29T14:00:00+07:00"),
        },
      ],
    });

    expect(check.hasConflict).toBe(true);
    expect(check.conflictingEvents).toHaveLength(1);
    expect(check.conflictingEvents[0]?.id).toBe("evt-1");
    // 2026-12-29 is also busy, so nearest suggested dates skip Dec 29
    expect(check.suggestedAvailableDates).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
  });

  it("scopes schedule queries strictly to authenticated creator", async () => {
    const listEventsMock = vi.fn().mockResolvedValue([]);
    const deps: PricingServiceDependencies = {
      listRateCardsByCreator: vi.fn().mockResolvedValue([]),
      upsertCreatorRateCard: vi.fn(),
      deleteCreatorRateCard: vi.fn(),
      listEventsByCreator: listEventsMock,
      createCreatorEvent: vi.fn(),
    };

    const result = await checkCreatorScheduleService(
      creatorA,
      "2026-12-30",
      "Asia/Jakarta",
      deps,
    );
    expect(listEventsMock).toHaveBeenCalledWith({ creatorId: creatorA.id });
    expect(result.hasConflict).toBe(false);
  });
});
