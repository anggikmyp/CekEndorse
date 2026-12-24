import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { OfferRecord } from "@/server/repositories/offer.repository";
import type { createApproval } from "@/server/repositories/approval-creation.repository";
import {
  createCreatorApprovalService,
  type ApprovalCreationServiceDependencies,
} from "@/server/services/approval-creation.service";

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

const inactiveCreator: AuthenticatedActor = {
  ...creatorA,
  status: "disabled",
};

const offerA: OfferRecord = {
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

const validPayload = {
  offerId: offerA.id,
  toolName: "save_deal",
  payload: {
    note: "Simpan kesepakatan endorsement",
  },
  idempotencyKey: "approval-test-001",
  expiresInMinutes: 60,
};

const approvalResult = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  offerId: offerA.id,
  creatorId: creatorA.id,
  toolName: "save_deal",
  status: "awaiting_approval",
} as Awaited<ReturnType<typeof createApproval>>;

function createMockDeps(
  options: {
    offer?: OfferRecord | null;
  } = {},
): ApprovalCreationServiceDependencies {
  return {
    findOfferById: vi.fn().mockResolvedValue(
      options.offer === undefined ? offerA : options.offer,
    ),
    createApproval: vi.fn().mockResolvedValue(approvalResult),
  };
}

describe("Creator approval creation service", () => {
  it("creates approval for an active creator who owns the offer", async () => {
    const deps = createMockDeps();

    const result = await createCreatorApprovalService({
      actor: creatorA,
      payload: validPayload,
      requestId: "req-approval-001",
      deps,
    });

    expect(result).toEqual(approvalResult);
    expect(deps.findOfferById).toHaveBeenCalledWith(offerA.id);
    expect(deps.createApproval).toHaveBeenCalledWith(
      expect.objectContaining({
        offerId: offerA.id,
        creatorId: creatorA.id,
        toolName: "save_deal",
        payload: validPayload.payload,
        idempotencyKey: validPayload.idempotencyKey,
        expiresInMinutes: 60,
        requestId: "req-approval-001",
      }),
    );
  });

  it("rejects Brand and inactive Creator", async () => {
    const deps = createMockDeps();

    await expect(
      createCreatorApprovalService({
        actor: brandA,
        payload: validPayload,
        deps,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    await expect(
      createCreatorApprovalService({
        actor: inactiveCreator,
        payload: validPayload,
        deps,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    expect(deps.findOfferById).not.toHaveBeenCalled();
    expect(deps.createApproval).not.toHaveBeenCalled();
  });

  it("rejects invalid payload and invalid idempotency key", async () => {
    const deps = createMockDeps();

    // Invalid UUID.
    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: {
          ...validPayload,
          offerId: "not-a-uuid",
        },
        deps,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    // Invalid idempotency key.
    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: {
          ...validPayload,
          idempotencyKey: "short",
        },
        deps,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    // Unknown field must be rejected because schema uses strict().
    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: {
          ...validPayload,
          unexpectedField: "not allowed",
        },
        deps,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    expect(deps.findOfferById).not.toHaveBeenCalled();
    expect(deps.createApproval).not.toHaveBeenCalled();
  });

  it("rejects unknown tools and tools that do not require approval", async () => {
    const deps = createMockDeps();

    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: {
          ...validPayload,
          toolName: "unknown_tool",
        },
        deps,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: {
          ...validPayload,
          toolName: "extract_offer",
        },
        deps,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    expect(deps.findOfferById).not.toHaveBeenCalled();
    expect(deps.createApproval).not.toHaveBeenCalled();
  });

  it("returns NOT_FOUND when the offer does not exist", async () => {
    const deps = createMockDeps({ offer: null });

    await expect(
      createCreatorApprovalService({
        actor: creatorA,
        payload: validPayload,
        deps,
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });

    expect(deps.createApproval).not.toHaveBeenCalled();
  });

  it("blocks IDOR when another creator attempts to use the offer", async () => {
    const deps = createMockDeps();

    await expect(
      createCreatorApprovalService({
        actor: creatorB,
        payload: validPayload,
        deps,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    expect(deps.findOfferById).toHaveBeenCalledWith(offerA.id);
    expect(deps.createApproval).not.toHaveBeenCalled();
  });
});