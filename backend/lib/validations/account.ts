import { z } from "zod";

export const deleteAccountRequestSchema = z
  .object({
    confirmation: z.literal("HAPUS AKUN SAYA"),
  })
  .strict();

export type DeleteAccountRequestInput = z.infer<
  typeof deleteAccountRequestSchema
>;
