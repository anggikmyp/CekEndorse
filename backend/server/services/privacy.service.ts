import "server-only";
import {
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  getCreatorDataSummary,
  getBrandDataSummary,
} from "@/server/repositories/privacy.repository";

export async function getPrivacyDataSummaryService(
  actor: AuthenticatedActor | null | undefined,
) {
  assertRole(actor, ["creator", "brand"]);

  if (actor.role === "creator") {
    const summary = await getCreatorDataSummary(actor.id);

    return {
      role: actor.role,
      ...summary,
    };
  }

  const summary = await getBrandDataSummary(actor.id);

  return {
    role: actor.role,
    ...summary,
  };
}
