import { describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import { deleteAccountService } from "@/server/services/account-deletion.service";

const creator: AuthenticatedActor = {
  id: "11111111-1111-4111-8111-111111111111",
  role: "creator",
  status: "active",
  isDemo: false,
};

const brand: AuthenticatedActor = {
  id: "22222222-2222-4222-8222-222222222222",
  role: "brand",
  status: "active",
  isDemo: false,
};

const demoCreator: AuthenticatedActor = {
  ...creator,
  isDemo: true,
};

const admin: AuthenticatedActor = {
  id: "33333333-3333-4333-8333-333333333333",
  role: "admin",
  status: "active",
  isDemo: false,
};

describe("Account deletion service", () => {
  it.each([creator, brand])(
    "rejects incorrect confirmation for role $role",
    async (actor) => {
      await expect(
        deleteAccountService(actor, {
          confirmation: "HAPUS AKUN",
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "VALIDATION_ERROR",
      });
    },
  );

  it("rejects demo accounts", async () => {
    await expect(
      deleteAccountService(demoCreator, {
        confirmation: "HAPUS AKUN SAYA",
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("rejects admin role", async () => {
    await expect(
      deleteAccountService(admin, {
        confirmation: "HAPUS AKUN SAYA",
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("rejects missing confirmation", async () => {
    await expect(
      deleteAccountService(creator, {}),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });
  });
});
