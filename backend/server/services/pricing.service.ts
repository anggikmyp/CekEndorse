import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/api/response";
import { assertRole, type AuthenticatedActor } from "@/server/policies/rbac";
import {
  buildRateCardLookup,
  deleteCreatorRateCard,
  listRateCardsByCreator,
  upsertCreatorRateCard,
  type RateCardRecord,
} from "@/server/repositories/rate-card.repository";
import {
  createCreatorEvent,
  listEventsByCreator,
  type CreatorEventRecord,
} from "@/server/repositories/schedule.repository";
import {
  calculateDeterministicPrice,
  CalculatePriceInputSchema,
  type ContentType,
  type PriceCalculationResult,
} from "@/server/tools/calculate-price";
import {
  DEFAULT_SCHEDULE_TIMEZONE,
  evaluateScheduleConflicts,
  type ScheduleCheckResult,
} from "@/server/tools/check-schedule";

const calculatePriceRequestSchema = CalculatePriceInputSchema.extend({
  useSavedRateCard: z.boolean().default(true),
});

export const upsertRateCardSchema = z.object({
  contentType: z.enum(["reels", "story", "feed", "video", "other"]),
  baseRate: z.number().int().min(0).max(1_000_000_000),
  minimumPrice: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  currency: z.string().trim().min(3).max(10).default("IDR"),
});

export const createEventRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  eventType: z.enum(["publish", "deadline", "reminder"]).default("publish"),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }).nullable().optional(),
  dealId: z.string().uuid().nullable().optional(),
});

export interface PricingServiceDependencies {
  listRateCardsByCreator: typeof listRateCardsByCreator;
  upsertCreatorRateCard: typeof upsertCreatorRateCard;
  deleteCreatorRateCard: typeof deleteCreatorRateCard;
  listEventsByCreator: typeof listEventsByCreator;
  createCreatorEvent: typeof createCreatorEvent;
}

const defaultDeps: PricingServiceDependencies = {
  listRateCardsByCreator,
  upsertCreatorRateCard,
  deleteCreatorRateCard,
  listEventsByCreator,
  createCreatorEvent,
};

export async function calculateCreatorPriceService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<PriceCalculationResult> {
  assertRole(actor, ["creator"]);

  const parsed = calculatePriceRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter perhitungan harga tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const { useSavedRateCard, ...calcInput } = parsed.data;
  const savedRateCards = useSavedRateCard
    ? buildRateCardLookup(await deps.listRateCardsByCreator(actor.id))
    : {};

  return calculateDeterministicPrice(calcInput, savedRateCards);
}

export async function listCreatorRateCardsService(
  actor: AuthenticatedActor | null | undefined,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<RateCardRecord[]> {
  assertRole(actor, ["creator"]);
  return deps.listRateCardsByCreator(actor.id);
}

export async function upsertCreatorRateCardService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<RateCardRecord> {
  assertRole(actor, ["creator"]);

  const parsed = upsertRateCardSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data rate card tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  return deps.upsertCreatorRateCard({
    creatorId: actor.id,
    contentType: parsed.data.contentType,
    baseRate: parsed.data.baseRate,
    minimumPrice: parsed.data.minimumPrice ?? null,
    currency: parsed.data.currency,
  });
}

export async function deleteCreatorRateCardService(
  actor: AuthenticatedActor | null | undefined,
  contentType: string,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<{ contentType: ContentType; deleted: boolean }> {
  assertRole(actor, ["creator"]);
  const parsed = z
    .enum(["reels", "story", "feed", "video", "other"])
    .safeParse(contentType);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Jenis konten rate card tidak valid.",
      status: 400,
    });
  }

  const deleted = await deps.deleteCreatorRateCard(actor.id, parsed.data);
  return { contentType: parsed.data, deleted };
}

export async function listCreatorEventsService(
  actor: AuthenticatedActor | null | undefined,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<CreatorEventRecord[]> {
  assertRole(actor, ["creator"]);
  return deps.listEventsByCreator({ creatorId: actor.id });
}

export async function createCreatorEventService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<CreatorEventRecord> {
  assertRole(actor, ["creator"]);

  const parsed = createEventRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data jadwal tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  return deps.createCreatorEvent({
    creatorId: actor.id,
    title: parsed.data.title,
    eventType: parsed.data.eventType,
    startsAt: new Date(parsed.data.startsAt),
    endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
    dealId: parsed.data.dealId ?? null,
  });
}

export async function checkCreatorScheduleService(
  actor: AuthenticatedActor | null | undefined,
  requestedDate: string | null | undefined,
  timezone = DEFAULT_SCHEDULE_TIMEZONE,
  deps: PricingServiceDependencies = defaultDeps,
): Promise<ScheduleCheckResult> {
  assertRole(actor, ["creator"]);
  const existingEvents = await deps.listEventsByCreator({ creatorId: actor.id });
  return evaluateScheduleConflicts({
    requestedDate,
    existingEvents,
    timezone,
  });
}
