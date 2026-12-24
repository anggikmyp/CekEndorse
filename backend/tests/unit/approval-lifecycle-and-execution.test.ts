import { describe, expect, it, vi } from "vitest";
import {
  assertRecipientAllowed,
  ResendEmailProvider,
  type EmailProvider,
} from "@/server/email/resend";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { ApprovalRecord } from "@/server/repositories/approval.repository";
import type { OfferRecord } from "@/server/repositories/offer.repository";
import {
  computePayloadHash,
  verifyPayloadHash,
} from "@/server/security/payload-hash";
import {
  approveApprovalService,
  editApprovalPayloadService,
  rejectApprovalService,
  type ApprovalServiceDependencies,
} from "@/server/services/approval.service";
import {
  executeApprovedActionService,
  type ApprovalExecutionDependencies,
} from "@/server/services/approval-execution.service";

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

const adminUser: AuthenticatedActor = {
  id: "44444444-4444-4444-8444-444444444444",
  role: "admin",
  status: "active",
  isDemo: false,
};

const OFFER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const APPROVAL_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const sampleOffer: OfferRecord = {
  id: OFFER_ID,
  creatorId: creatorA.id,
  brandId: brandA.id,
  offerLinkId: null,
  source: "form",
  sourcePlatform: "formulir",
  rawText: "Tawaran 1 Reels Rp500.000",
  brandName: "Kilau Skincare",
  budgetAmount: 500_000,
  budgetCurrency: "IDR",
  status: "under_review",
  riskLevel: "low",
  createdAt: new Date("2026-12-20T10:00:00Z"),
  updatedAt: new Date("2026-12-20T10:00:00Z"),
};

function makeApproval(
  overrides: Partial<ApprovalRecord> = {},
): ApprovalRecord {
  const payloadSnapshot = overrides.payloadSnapshot ?? {
    offerId: OFFER_ID,
    recipientEmail: "allowed@cekendorse.test",
    subject: "Balasan Endorsement Kilau Skincare",
    body: "Halo tim Kilau Skincare, saya mengusulkan harga Rp850.000 dengan hak pakai 30 hari.",
    publishToBrandPortal: true,
  };
  return {
    id: APPROVAL_ID,
    offerId: OFFER_ID,
    creatorId: creatorA.id,
    requestedBy: "agent",
    toolName: "send_email",
    toolTier: 2,
    payloadSnapshot,
    payloadHash: overrides.payloadHash ?? computePayloadHash(payloadSnapshot),
    status: "awaiting_approval",
    idempotencyKey: "approval-key-1",
    expiresAt: new Date("2026-12-25T10:00:00Z"),
    approvedAt: null,
    executedAt: null,
    executionRef: null,
    errorCode: null,
    createdAt: new Date("2026-12-22T01:00:00Z"),
    updatedAt: new Date("2026-12-22T01:00:00Z"),
    ...overrides,
  };
}

describe("Phase B7.1 Payload Hash Integrity", () => {
  it("computes identical canonical hashes regardless of key ordering", () => {
    const h1 = computePayloadHash({ b: 2, a: 1, nested: { y: true, x: "ok" } });
    const h2 = computePayloadHash({ nested: { x: "ok", y: true }, a: 1, b: 2 });
    expect(h1).toBe(h2);
    expect(verifyPayloadHash({ a: 1, b: 2, nested: { x: "ok", y: true } }, h1)).toBe(
      true,
    );
    expect(verifyPayloadHash({ a: 1, b: 999, nested: { x: "ok", y: true } }, h1)).toBe(
      false,
    );
  });
});

describe("Phase B7.2 Approval Operations & RBAC", () => {
  const fixedNow = new Date("2026-12-22T12:00:00Z");

  function makeApprovalDeps(record: ApprovalRecord): ApprovalServiceDependencies {
    return {
      listApprovalsByCreator: vi.fn().mockResolvedValue({ items: [record], total: 1 }),
      findApprovalById: vi.fn().mockResolvedValue(record),
      listApprovalEventsByApprovalId: vi.fn().mockResolvedValue([]),
      updateApprovalPayloadAndInvalidate: vi.fn().mockImplementation(async (args) => ({
        ...record,
        payloadSnapshot: args.payloadSnapshot,
        payloadHash: args.newPayloadHash,
        status: "awaiting_approval",
        approvedAt: null,
      })),
      markApprovalExpiredRecord: vi.fn().mockResolvedValue(undefined),
      approveApprovalRecord: vi.fn().mockResolvedValue({
        ...record,
        status: "approved",
        approvedAt: fixedNow,
      }),
      rejectApprovalRecord: vi.fn().mockResolvedValue({
        ...record,
        status: "rejected",
      }),
    };
  }

  it("blocks Brand, Admin, and Creator B from approving, editing, or rejecting", async () => {
    const approval = makeApproval();
    const deps = makeApprovalDeps(approval);

    for (const unauthorized of [brandA, adminUser, creatorB]) {
      await expect(
        approveApprovalService(
          unauthorized,
          APPROVAL_ID,
          { payloadHash: approval.payloadHash },
          "req-1",
          deps,
          fixedNow,
        ),
      ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

      await expect(
        rejectApprovalService(unauthorized, APPROVAL_ID, "req-2", deps),
      ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
    }
  });

  it("returns 412 PRECONDITION_FAILED if payloadHash does not match current preview", async () => {
    const approval = makeApproval();
    const deps = makeApprovalDeps(approval);

    await expect(
      approveApprovalService(
        creatorA,
        APPROVAL_ID,
        { payloadHash: "0".repeat(64) },
        "req-3",
        deps,
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 412, code: "PRECONDITION_FAILED" });
  });

  it("computes a new hash and invalidates prior approval when payload is edited", async () => {
    const approvedRecord = makeApproval({
      status: "approved",
      approvedAt: new Date("2026-12-22T11:00:00Z"),
    });
    const deps = makeApprovalDeps(approvedRecord);

    const edited = await editApprovalPayloadService(
      creatorA,
      APPROVAL_ID,
      {
        payload: {
          recipientEmail: "allowed@cekendorse.test",
          subject: "Balasan Revisi Harga",
          body: "Halo tim Kilau Skincare, saya ubah usulan harga menjadi Rp950.000.",
          publishToBrandPortal: true,
        },
      },
      "req-4",
      deps,
      fixedNow,
    );

    expect(edited.status).toBe("awaiting_approval");
    expect(edited.approvedAt).toBeNull();
    expect(edited.payloadHash).not.toBe(approvedRecord.payloadHash);
  });

  it("rejects expired approvals with 409 CONFLICT", async () => {
    const expiredApproval = makeApproval({
      expiresAt: new Date("2026-12-21T00:00:00Z"),
    });
    const deps = makeApprovalDeps(expiredApproval);

    await expect(
      approveApprovalService(
        creatorA,
        APPROVAL_ID,
        { payloadHash: expiredApproval.payloadHash },
        "req-5",
        deps,
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
    expect(deps.markApprovalExpiredRecord).toHaveBeenCalledTimes(1);
  });
});

describe("Phase B7.3 & B8 Safe Idempotent Execution & Resend Allowlist", () => {
  const fixedNow = new Date("2026-12-22T12:00:00Z");

  function makeExecutionDeps(
    record: ApprovalRecord,
    emailProvider: EmailProvider,
  ): ApprovalExecutionDependencies {
    return {
      findApprovalById: vi.fn().mockResolvedValue(record),
      findOfferById: vi.fn().mockResolvedValue(sampleOffer),
      claimApprovalForExecution: vi
        .fn()
        .mockResolvedValue({ ...record, status: "executing" }),
      markApprovalExpiredRecord: vi.fn().mockResolvedValue(undefined),
      markApprovalExecutionSucceeded: vi
        .fn()
        .mockImplementation(async (args) => ({
          ...record,
          status: "succeeded",
          executedAt: fixedNow,
          executionRef: args.executionRef,
        })),
      markApprovalExecutionFailed: vi.fn().mockResolvedValue(undefined),
      persistApprovedDeal: vi.fn().mockResolvedValue({ dealId: "deal-1" }),
      persistApprovedReminder: vi
        .fn()
        .mockResolvedValue({ eventId: "evt-1", jobId: "job-1" }),
      persistApprovedBrandReply: vi
        .fn()
        .mockResolvedValue({ messageId: "msg-1" }),
      getEmailProvider: () => emailProvider,
    };
  }

  it("refuses execution of unapproved, rejected, or hash-tampered approvals", async () => {
    const emailMock: EmailProvider = {
      providerName: "resend",
      sendEmail: vi.fn(),
    };

    const pending = makeApproval({ status: "awaiting_approval" });
    await expect(
      executeApprovedActionService(
        creatorA,
        APPROVAL_ID,
        "idem-key-12345",
        "req-e1",
        makeExecutionDeps(pending, emailMock),
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });

    const rejected = makeApproval({ status: "rejected" });
    await expect(
      executeApprovedActionService(
        creatorA,
        APPROVAL_ID,
        "idem-key-12346",
        "req-e2",
        makeExecutionDeps(rejected, emailMock),
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });

    const tampered = makeApproval({
      status: "approved",
      payloadHash: "f".repeat(64),
    });
    await expect(
      executeApprovedActionService(
        creatorA,
        APPROVAL_ID,
        "idem-key-12347",
        "req-e3",
        makeExecutionDeps(tampered, emailMock),
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 412, code: "PRECONDITION_FAILED" });

    expect(emailMock.sendEmail).not.toHaveBeenCalled();
  });

  it("executes approved send_email ONCE and prevents double email on replay/double-click", async () => {
    const approved = makeApproval({ status: "approved", approvedAt: fixedNow });
    const sendEmailMock = vi.fn().mockResolvedValue({
      provider: "resend",
      providerMessageId: "re_msg_123",
      recipient: "allowed@cekendorse.test",
      submittedAt: fixedNow.toISOString(),
    });
    const emailProvider: EmailProvider = {
      providerName: "resend",
      sendEmail: sendEmailMock,
    };

    const deps = makeExecutionDeps(approved, emailProvider);

    const first = await executeApprovedActionService(
      creatorA,
      APPROVAL_ID,
      "idem-key-12348",
      "req-e4",
      deps,
      fixedNow,
    );

    expect(first.deduplicated).toBe(false);
    expect(first.executionRef).toBe("email:re_msg_123");
    expect(first.sideEffects.messageId).toBe("msg-1");
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(deps.persistApprovedBrandReply).toHaveBeenCalledTimes(1);

    // Replay after already succeeded -> returns idempotent result, NEVER sends 2nd email
    const alreadySucceeded = {
      ...approved,
      status: "succeeded" as const,
      executionRef: "email:re_msg_123",
    };
    const replayDeps = makeExecutionDeps(alreadySucceeded, emailProvider);
    const second = await executeApprovedActionService(
      creatorA,
      APPROVAL_ID,
      "idem-key-12348",
      "req-e5",
      replayDeps,
      fixedNow,
    );

    expect(second.deduplicated).toBe(true);
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(replayDeps.persistApprovedBrandReply).not.toHaveBeenCalled();
  });

  it("enforces EMAIL_TEST_RECIPIENTS allowlist and marks execution failed if Resend fails", async () => {
    expect(() =>
      assertRecipientAllowed("evil@outside.test", ["allowed@cekendorse.test"], true),
    ).toThrow(/EMAIL_TEST_RECIPIENTS/);

    const failingResend = new ResendEmailProvider({
      apiKey: "re_test_key",
      from: "noreply@cekendorse.test",
      allowedRecipients: ["allowed@cekendorse.test"],
      enforceAllowlist: true,
      fetchImpl: vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response("upstream error", { status: 503 })),
    });

    const approved = makeApproval({ status: "approved", approvedAt: fixedNow });
    const deps = makeExecutionDeps(approved, failingResend);

    await expect(
      executeApprovedActionService(
        creatorA,
        APPROVAL_ID,
        "idem-key-12349",
        "req-e6",
        deps,
        fixedNow,
      ),
    ).rejects.toMatchObject({ status: 503, code: "SERVICE_UNAVAILABLE" });

    expect(deps.markApprovalExecutionSucceeded).not.toHaveBeenCalled();
    expect(deps.markApprovalExecutionFailed).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: "SERVICE_UNAVAILABLE" }),
    );
  });

  it("executes approved Tier 1 save_deal and create_reminder safely", async () => {
    const emailMock: EmailProvider = { providerName: "resend", sendEmail: vi.fn() };

    const dealPayload = {
      offerId: OFFER_ID,
      finalPrice: 850_000,
      currency: "IDR",
      usageRights: "Organik 30 hari",
      revisions: 2,
      publishDate: "2026-12-30",
      deadline: "2026-12-29",
    };
    const dealApproval = makeApproval({
      toolName: "save_deal",
      toolTier: 1,
      status: "approved",
      payloadSnapshot: dealPayload,
      payloadHash: computePayloadHash(dealPayload),
    });
    const dealDeps = makeExecutionDeps(dealApproval, emailMock);
    const dealOut = await executeApprovedActionService(
      creatorA,
      APPROVAL_ID,
      "idem-deal-12345",
      "req-d1",
      dealDeps,
      fixedNow,
    );
    expect(dealOut.executionRef).toBe("deal:deal-1");
    expect(dealDeps.persistApprovedDeal).toHaveBeenCalledTimes(1);

    const reminderPayload = {
      offerId: OFFER_ID,
      title: "Deadline kirim draft Reels Kilau Skincare",
      remindAt: "2026-12-29T09:00:00+07:00",
      eventType: "reminder",
    };
    const reminderApproval = makeApproval({
      toolName: "create_reminder",
      toolTier: 1,
      status: "approved",
      payloadSnapshot: reminderPayload,
      payloadHash: computePayloadHash(reminderPayload),
    });
    const reminderDeps = makeExecutionDeps(reminderApproval, emailMock);
    const remOut = await executeApprovedActionService(
      creatorA,
      APPROVAL_ID,
      "idem-rem-12345",
      "req-r1",
      reminderDeps,
      fixedNow,
    );
    expect(remOut.executionRef).toBe("event:evt-1");
    expect(reminderDeps.persistApprovedReminder).toHaveBeenCalledTimes(1);
  });
});
