import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import type { DealRecord, DealStatusHistoryItem } from "@/server/repositories/deal.repository";
import type { NotificationRecord, ScheduledJobRecord } from "@/server/repositories/job.repository";
import {
  computeRetryBackoffMs,
  listUserNotificationsService,
  markUserNotificationReadService,
  processDueScheduledJobsService,
  verifyCronSecret,
  type CronServiceDependencies,
  type NotificationServiceDependencies,
} from "@/server/services/cron.service";
import {
  getDealDetailService,
  listDealsService,
  updateDealService,
  type DealServiceDependencies,
} from "@/server/services/deal.service";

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

function makeDeal(overrides: Partial<DealRecord> = {}): DealRecord {
  return {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    offerId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    creatorId: creatorA.id,
    brandId: brandA.id,
    brandName: "Kilau Skincare",
    finalPrice: 1_180_000,
    currency: "IDR",
    usageRights: "Paid ads 30 hari",
    revisions: 2,
    publishDate: new Date("2026-12-29T09:00:00+07:00"),
    deadline: new Date("2026-12-29T18:00:00+07:00"),
    status: "accepted",
    createdAt: new Date("2026-12-24T10:00:00Z"),
    updatedAt: new Date("2026-12-24T10:00:00Z"),
    ...overrides,
  };
}

describe("Phase B9.1 Deals Lifecycle, Transitions & Tenant Isolation (FR-11)", () => {
  it("allows valid deal state transitions (accepted -> deal_active -> completed) and rejects invalid ones (completed/cancelled)", async () => {
    const dealAccepted = makeDeal({ status: "accepted" });
    const dealActive = makeDeal({ status: "deal_active" });
    const dealCompleted = makeDeal({ status: "completed" });
    const dealCancelled = makeDeal({ status: "cancelled" });

    const updateDealRecordMock = vi
      .fn()
      .mockResolvedValueOnce(dealActive)
      .mockResolvedValueOnce(dealCompleted);

    const findDealByIdMock = vi
      .fn()
      .mockResolvedValueOnce(dealAccepted)
      .mockResolvedValueOnce(dealActive)
      .mockResolvedValueOnce(dealCompleted)
      .mockResolvedValueOnce(dealCancelled);

    const deps: DealServiceDependencies = {
      listDealsByCreator: vi.fn(),
      listDealsByBrand: vi.fn(),
      findDealById: findDealByIdMock,
      listDealStatusHistory: vi.fn().mockResolvedValue([]),
      updateDealRecord: updateDealRecordMock,
    };

    const res1 = await updateDealService(
      creatorA,
      dealAccepted.id,
      { status: "deal_active" },
      "req-deal-1",
      deps,
    );
    expect(res1.status).toBe("deal_active");

    const res2 = await updateDealService(
      creatorA,
      dealAccepted.id,
      { status: "completed" },
      "req-deal-2",
      deps,
    );
    expect(res2.status).toBe("completed");

    await expect(
      updateDealService(
        creatorA,
        dealAccepted.id,
        { status: "deal_active" },
        "req-deal-3",
        deps,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });

    await expect(
      updateDealService(
        creatorA,
        dealAccepted.id,
        { status: "accepted" },
        "req-deal-4",
        deps,
      ),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
  });

  it("enforces RBAC & tenant isolation for Creator, Brand, and Admin across list, detail, and PATCH", async () => {
    const deal = makeDeal();
    const history: DealStatusHistoryItem[] = [
      {
        id: "hist-1",
        action: "deal.status_updated",
        actorRole: "creator",
        fromStatus: "accepted",
        toStatus: "deal_active",
        createdAt: new Date("2026-12-25T08:00:00Z"),
      },
    ];

    const listDealsByCreatorMock = vi.fn().mockResolvedValue({
      items: [deal],
      total: 1,
    });
    const listDealsByBrandMock = vi.fn().mockResolvedValue({
      items: [deal],
      total: 1,
    });

    const deps: DealServiceDependencies = {
      listDealsByCreator: listDealsByCreatorMock,
      listDealsByBrand: listDealsByBrandMock,
      findDealById: vi.fn().mockResolvedValue(deal),
      listDealStatusHistory: vi.fn().mockResolvedValue(history),
      updateDealRecord: vi.fn().mockResolvedValue(deal),
    };

    // Creator A reads list & detail
    const creatorList = await listDealsService(creatorA, {}, deps);
    expect(creatorList.items).toHaveLength(1);
    const creatorDetail = await getDealDetailService(creatorA, deal.id, deps);
    expect(creatorDetail.history).toHaveLength(1);

    // Brand A reads own deal list & detail, but CANNOT mutate via PATCH
    const brandList = await listDealsService(brandA, {}, deps);
    expect(brandList.items).toHaveLength(1);
    const brandDetail = await getDealDetailService(brandA, deal.id, deps);
    expect(brandDetail.deal.id).toBe(deal.id);
    await expect(
      updateDealService(brandA, deal.id, { status: "completed" }, "req-brand-patch", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // Creator B and Brand B cannot read Creator A / Brand A's deal
    await expect(
      getDealDetailService(creatorB, deal.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
    await expect(
      getDealDetailService(brandB, deal.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // Creator B cannot mutate Creator A's deal
    await expect(
      updateDealService(creatorB, deal.id, { revisions: 3 }, "req-idor", deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // Admin cannot access private deal lists, details, or updates
    await expect(listDealsService(adminUser, {}, deps)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
    await expect(
      getDealDetailService(adminUser, deal.id, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });
});

describe("Phase B9.2 Vercel Cron Authentication, Durable Job Claiming & Notifications (FR-12)", () => {
  it("verifies CRON_SECRET via x-cron-secret or Authorization Bearer and rejects missing/wrong secrets", () => {
    const validHeaderReq = new Request("http://localhost:3001/api/cron/process-jobs", {
      headers: { "x-cron-secret": "super-cron-secret-1234" },
    });
    expect(() =>
      verifyCronSecret(validHeaderReq, "super-cron-secret-1234"),
    ).not.toThrow();

    const validBearerReq = new Request("http://localhost:3001/api/cron/process-jobs", {
      headers: { authorization: "Bearer super-cron-secret-1234" },
    });
    expect(() =>
      verifyCronSecret(validBearerReq, "super-cron-secret-1234"),
    ).not.toThrow();

    const wrongReq = new Request("http://localhost:3001/api/cron/process-jobs", {
      headers: { "x-cron-secret": "wrong-secret-0000" },
    });
    expect(() =>
      verifyCronSecret(wrongReq, "super-cron-secret-1234"),
    ).toThrowError(/Kredensial cron tidak valid/);

    expect(() => verifyCronSecret(validHeaderReq, "")).toThrowError(
      /CRON_SECRET belum dikonfigurasi/,
    );
  });

  it("processes send_reminder idempotently, schedules backoff retry on transient errors, and marks terminal failed at maxAttempts", async () => {
    const now = new Date("2026-12-25T08:00:00Z");
    const jobSuccess: ScheduledJobRecord = {
      id: "10000000-0000-4000-8000-000000000001",
      creatorId: creatorA.id,
      jobType: "send_reminder",
      payload: {
        offerId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        eventId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        title: "Tenggat Endorse Kilau Skincare",
      },
      runAt: now,
      status: "claimed",
      idempotencyKey: "reminder-job:1",
      attempts: 1,
      maxAttempts: 3,
      lockedAt: now,
      lastErrorCode: null,
      createdAt: now,
      updatedAt: now,
    };

    const jobRetryable: ScheduledJobRecord = {
      ...jobSuccess,
      id: "10000000-0000-4000-8000-000000000002",
      jobType: "unknown_future_job",
      idempotencyKey: "reminder-job:2",
      attempts: 1,
      maxAttempts: 3,
    };

    const jobTerminal: ScheduledJobRecord = {
      ...jobSuccess,
      id: "10000000-0000-4000-8000-000000000003",
      jobType: "unknown_future_job",
      idempotencyKey: "reminder-job:3",
      attempts: 3,
      maxAttempts: 3,
    };

    const createNotificationMock = vi.fn().mockResolvedValue({
      notification: {
        id: "notif-1",
        userId: creatorA.id,
        type: "reminder_due",
        title: "Tenggat Endorse Kilau Skincare",
        body: "Pengingat jadwal untuk tawaran endorsement terkait telah jatuh tempo.",
        entityId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        readAt: null,
        createdAt: now,
      },
      deduplicated: false,
    });
    const markSucceededMock = vi.fn().mockResolvedValue(undefined);
    const markRetryOrFailedMock = vi.fn().mockResolvedValue(undefined);

    const deps: CronServiceDependencies = {
      claimDueScheduledJobs: vi
        .fn()
        .mockResolvedValueOnce([jobSuccess, jobRetryable, jobTerminal])
        .mockResolvedValueOnce([]), // second invocation finds 0 unclaimed due jobs
      createReminderNotificationIdempotent: createNotificationMock,
      markScheduledJobSucceeded: markSucceededMock,
      markScheduledJobRetryOrFailed: markRetryOrFailedMock,
    };

    const firstRun = await processDueScheduledJobsService(deps, { now });
    expect(firstRun).toMatchObject({
      claimed: 3,
      succeeded: 1,
      retried: 1,
      failed: 1,
    });
    expect(createNotificationMock).toHaveBeenCalledTimes(1);
    expect(markSucceededMock).toHaveBeenCalledWith(jobSuccess.id, now);
    expect(markRetryOrFailedMock).toHaveBeenCalledTimes(2);
    expect(computeRetryBackoffMs(1)).toBe(5 * 60_000);
    expect(computeRetryBackoffMs(2)).toBe(10 * 60_000);
    expect(computeRetryBackoffMs(5)).toBe(60 * 60_000);

    // Second invocation (after atomic claim exhausted due jobs) triggers ZERO duplicate side effects
    const secondRun = await processDueScheduledJobsService(deps, { now });
    expect(secondRun).toMatchObject({
      claimed: 0,
      succeeded: 0,
      retried: 0,
      failed: 0,
    });
    expect(createNotificationMock).toHaveBeenCalledTimes(1);
  });

  it("scopes notifications strictly to owning creator/brand and denies admin", async () => {
    const notif: NotificationRecord = {
      id: "99999999-9999-4999-8999-999999999999",
      userId: creatorA.id,
      type: "reminder_due",
      title: "Tenggat Besok",
      body: "Siapkan draft konten.",
      entityId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      readAt: new Date("2026-12-25T08:05:00Z"),
      createdAt: new Date("2026-12-25T08:00:00Z"),
    };

    const deps: NotificationServiceDependencies = {
      listNotificationsByUser: vi.fn().mockResolvedValue({
        items: [notif],
        total: 1,
        unreadCount: 0,
      }),
      markNotificationReadById: vi
        .fn()
        .mockImplementation(async ({ userId }) =>
          userId === creatorA.id ? notif : null,
        ),
    };

    const listRes = await listUserNotificationsService(creatorA, {}, deps);
    expect(listRes.items).toHaveLength(1);
    expect(listRes.unreadCount).toBe(0);

    const readRes = await markUserNotificationReadService(creatorA, notif.id, deps);
    expect(readRes.id).toBe(notif.id);

    await expect(
      markUserNotificationReadService(creatorB, notif.id, deps),
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });

    await expect(
      listUserNotificationsService(adminUser, {}, deps),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });
});
