
import { and, eq, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  profiles,
  creatorProfiles,
  brandProfiles,
} from "@/server/db/schema/users";
import {
  offerLinks,
  offers,
  offerAnalyses,
  rateCards,
} from "@/server/db/schema/offers";
import {
  deals,
  messages,
  events,
} from "@/server/db/schema/deals";
import {
  approvals,
  approvalEvents,
} from "@/server/db/schema/approvals";
import {
  agentRuns,
  agentToolCalls,
} from "@/server/db/schema/agent";
import {
  notifications,
  scheduledJobs,
} from "@/server/db/schema/operations";

type CountableTable =
  | typeof offers
  | typeof offerLinks
  | typeof offerAnalyses
  | typeof rateCards
  | typeof deals
  | typeof events
  | typeof approvals
  | typeof notifications
  | typeof agentRuns
  | typeof agentToolCalls
  | typeof scheduledJobs;

async function countRows(
  db: ReturnType<typeof getDb>,
  table: CountableTable,
  condition: SQL,
): Promise<number> {
  const result = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(table)
    .where(condition);

  return result[0]?.total ?? 0;
}

export async function getCreatorDataSummary(userId: string) {
  const db = getDb();
  const ownOffer = eq(offers.creatorId, userId);

  const [
    profile,
    creatorProfile,
    offerCount,
    offerLinkCount,
    analysisCount,
    rateCardCount,
    dealCount,
    messageCount,
    eventCount,
    approvalCount,
    approvalEventCount,
    agentRunCount,
    agentToolCallCount,
    notificationCount,
    scheduledJobCount,
  ] = await Promise.all([
    db.select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1),

    db.select({ userId: creatorProfiles.userId })
      .from(creatorProfiles)
      .where(eq(creatorProfiles.userId, userId))
      .limit(1),

    countRows(db, offers, ownOffer),
    countRows(db, offerLinks, eq(offerLinks.creatorId, userId)),
    countRows(db, offerAnalyses, eq(offerAnalyses.creatorId, userId)),
    countRows(db, rateCards, eq(rateCards.creatorId, userId)),
    countRows(db, deals, eq(deals.creatorId, userId)),
    db.select({ total: sql<number>`count(*)::int` })
      .from(messages)
      .innerJoin(offers, eq(messages.offerId, offers.id))
      .where(ownOffer)
      .then((rows) => rows[0]?.total ?? 0),
    countRows(db, events, eq(events.creatorId, userId)),
    countRows(db, approvals, eq(approvals.creatorId, userId)),
    db.select({ total: sql<number>`count(*)::int` })
      .from(approvalEvents)
      .innerJoin(approvals, eq(approvalEvents.approvalId, approvals.id))
      .where(eq(approvals.creatorId, userId))
      .then((rows) => rows[0]?.total ?? 0),
    countRows(db, agentRuns, eq(agentRuns.creatorId, userId)),
    countRows(db, agentToolCalls, eq(agentToolCalls.creatorId, userId)),
    countRows(db, notifications, eq(notifications.userId, userId)),
    countRows(db, scheduledJobs, eq(scheduledJobs.creatorId, userId)),
  ]);

  return {
    profile: profile.length > 0,
    creatorProfile: creatorProfile.length > 0,
    categories: [
      { key: "offers", count: offerCount },
      { key: "offer_links", count: offerLinkCount },
      { key: "offer_analyses", count: analysisCount },
      { key: "rate_cards", count: rateCardCount },
      { key: "deals", count: dealCount },
      { key: "messages", count: messageCount },
      { key: "events", count: eventCount },
      { key: "approvals", count: approvalCount },
      { key: "approval_events", count: approvalEventCount },
      { key: "agent_runs", count: agentRunCount },
      { key: "agent_tool_calls", count: agentToolCallCount },
      { key: "notifications", count: notificationCount },
      { key: "scheduled_jobs", count: scheduledJobCount },
    ],
  };
}

export async function getBrandDataSummary(userId: string) {
  const db = getDb();

  const [
    profile,
    brandProfile,
    offerCount,
    dealCount,
    messageCount,
    notificationCount,
  ] = await Promise.all([
    db.select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1),

    db.select({ userId: brandProfiles.userId })
      .from(brandProfiles)
      .where(eq(brandProfiles.userId, userId))
      .limit(1),

    countRows(db, offers, eq(offers.brandId, userId)),
    countRows(db, deals, eq(deals.brandId, userId)),

    db.select({ total: sql<number>`count(*)::int` })
      .from(messages)
      .innerJoin(offers, eq(messages.offerId, offers.id))
      .where(
        and(
          eq(offers.brandId, userId),
          eq(messages.visibility, "brand_visible"),
        ),
      )
      .then((rows) => rows[0]?.total ?? 0),

    countRows(db, notifications, eq(notifications.userId, userId)),
  ]);

  return {
    profile: profile.length > 0,
    brandProfile: brandProfile.length > 0,
    categories: [
      { key: "offers", count: offerCount },
      { key: "deals", count: dealCount },
      { key: "messages", count: messageCount },
      { key: "notifications", count: notificationCount },
    ],
  };
}
