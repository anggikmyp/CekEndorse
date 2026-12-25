import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { brandProfiles, creatorProfiles, profiles } from "@/server/db/schema";
import type { AccountStatus, UserRole, VerificationStatus } from "@/types/domain";

export interface UserProfileRecord {
  id: string;
  displayName: string;
  role: UserRole;
  status: AccountStatus;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
  creatorProfile?: {
    bio: string | null;
    primaryPlatform: string | null;
    maxRevisionsDefault: number | null;
    usageRightsPolicy: string | null;
  } | null;
  brandProfile?: {
    brandName: string;
    businessCategory: string | null;
    contactEmail: string | null;
    verificationStatus: VerificationStatus;
  } | null;
}

export async function findProfileById(
  userId: string,
): Promise<UserProfileRecord | null> {
  const db = getDb();
  const [profile] = await db
    .select({
      id: profiles.id,
      displayName: profiles.displayName,
      role: profiles.role,
      status: profiles.status,
      isDemo: profiles.isDemo,
      createdAt: profiles.createdAt,
      updatedAt: profiles.updatedAt,
    })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (!profile) {
    return null;
  }

  const base: UserProfileRecord = {
    id: profile.id,
    displayName: profile.displayName,
    role: profile.role as UserRole,
    status: profile.status as AccountStatus,
    isDemo: profile.isDemo,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };

  if (base.role === "creator") {
    const [creator] = await db
      .select({
        bio: creatorProfiles.bio,
        primaryPlatform: creatorProfiles.primaryPlatform,
        maxRevisionsDefault: creatorProfiles.maxRevisionsDefault,
        usageRightsPolicy: creatorProfiles.usageRightsPolicy,
      })
      .from(creatorProfiles)
      .where(eq(creatorProfiles.userId, userId))
      .limit(1);

    base.creatorProfile = creator ?? null;
  } else if (base.role === "brand") {
    const [brand] = await db
      .select({
        brandName: brandProfiles.brandName,
        businessCategory: brandProfiles.businessCategory,
        contactEmail: brandProfiles.contactEmail,
        verificationStatus: brandProfiles.verificationStatus,
      })
      .from(brandProfiles)
      .where(eq(brandProfiles.userId, userId))
      .limit(1);

    base.brandProfile = brand
      ? {
          brandName: brand.brandName,
          businessCategory: brand.businessCategory,
          contactEmail: brand.contactEmail,
          verificationStatus: brand.verificationStatus as VerificationStatus,
        }
      : null;
  }

  return base;
}

export async function createCreatorAccountProfile(input: {
  userId: string;
  displayName: string;
  primaryPlatform?: string;
  isDemo?: boolean;
}): Promise<UserProfileRecord> {
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.insert(profiles).values({
      id: input.userId,
      displayName: input.displayName,
      role: "creator",
      status: "active",
      isDemo: input.isDemo ?? false,
    });

    await tx.insert(creatorProfiles).values({
      userId: input.userId,
      primaryPlatform: input.primaryPlatform ?? null,
    });
  });

  const created = await findProfileById(input.userId);
  if (!created) {
    throw new Error("Failed to load created creator profile.");
  }
  return created;
}

export async function createBrandAccountProfile(input: {
  userId: string;
  displayName: string;
  brandName: string;
  businessCategory?: string | null;
  contactEmail?: string;
  isDemo?: boolean;
}): Promise<UserProfileRecord> {
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.insert(profiles).values({
      id: input.userId,
      displayName: input.displayName,
      role: "brand",
      status: "active",
      isDemo: input.isDemo ?? false,
    });

    await tx.insert(brandProfiles).values({
      userId: input.userId,
      brandName: input.brandName,
      businessCategory: input.businessCategory ?? null,
      contactEmail: input.contactEmail ?? null,
      verificationStatus: "unverified",
    });
  });

  const created = await findProfileById(input.userId);
  if (!created) {
    throw new Error("Failed to load created brand profile.");
  }
  return created;
}
