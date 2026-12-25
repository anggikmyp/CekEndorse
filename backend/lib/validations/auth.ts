import { z } from "zod";

export const PUBLIC_REGISTRATION_ROLES = ["creator", "brand"] as const;
export type PublicRegistrationRole = (typeof PUBLIC_REGISTRATION_ROLES)[number];

const emailSchema = z.string().trim().email("Format email tidak valid.").max(255);
const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(128, "Kata sandi maksimal 128 karakter.");

export const registerCreatorSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    displayName: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(100, "Nama maksimal 100 karakter."),
    primaryPlatform: z.string().trim().max(50).optional(),
  })
  .strict();

export type RegisterCreatorInput = z.infer<typeof registerCreatorSchema>;

export const registerBrandSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    brandName: z
      .string()
      .trim()
      .min(2, "Nama brand minimal 2 karakter.")
      .max(120, "Nama brand maksimal 120 karakter."),
    businessCategory: z
      .string()
      .trim()
      .min(2, "Kategori bisnis minimal 2 karakter.")
      .max(80, "Kategori bisnis maksimal 80 karakter.")
      .optional(),
  })
  .strict();

export type RegisterBrandInput = z.infer<typeof registerBrandSchema>;

export const registerRequestSchema = z.discriminatedUnion(
  "accountType",
  [
    registerCreatorSchema.extend({
      accountType: z.literal("creator"),
    }),
    registerBrandSchema.extend({
      accountType: z.literal("brand"),
    }),
  ],
  {
    errorMap: () => ({
      message: "Jenis akun publik hanya boleh creator atau brand.",
    }),
  },
);

export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
