import { z } from "zod";

export const PUBLIC_REGISTRATION_ROLES = ["creator", "brand"] as const;
export type PublicRegistrationRole = (typeof PUBLIC_REGISTRATION_ROLES)[number];

export const registerRequestSchema = z
  .object({
    email: z.string().trim().email("Format email tidak valid.").max(255),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(128, "Kata sandi maksimal 128 karakter."),
    displayName: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(100, "Nama maksimal 100 karakter."),
    accountType: z.enum(PUBLIC_REGISTRATION_ROLES, {
      errorMap: () => ({
        message: "Jenis akun publik hanya boleh creator atau brand.",
      }),
    }),
    primaryPlatform: z.string().trim().max(50).optional(),
    brandName: z.string().trim().min(2).max(120).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.accountType === "brand" && !data.brandName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["brandName"],
        message: "Nama brand wajib diisi untuk akun brand.",
      });
    }
  });

export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
