import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validations/pagination";
import { BRAND_RESPONSES, OFFER_STATUSES } from "@/types/domain";

export const OFFER_RAW_TEXT_MAX_LENGTH = 4000;

export const uuidParamSchema = z.string().uuid("ID resource tidak valid.");

export const createCreatorOfferSchema = z
  .object({
    rawText: z
      .string()
      .trim()
      .min(1, "Teks tawaran tidak boleh kosong.")
      .max(
        OFFER_RAW_TEXT_MAX_LENGTH,
        `Teks tawaran maksimal ${OFFER_RAW_TEXT_MAX_LENGTH} karakter.`,
      ),
    sourcePlatform: z
      .string()
      .trim()
      .min(1)
      .max(64, "Platform asal maksimal 64 karakter.")
      .optional(),
  })
  .strict();

export type CreateCreatorOfferInput = z.infer<typeof createCreatorOfferSchema>;

export const listCreatorOffersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(OFFER_STATUSES).optional(),
});

export type ListCreatorOffersQuery = z.infer<typeof listCreatorOffersQuerySchema>;

export const updateCreatorOfferSchema = z
  .object({
    brandName: z.string().trim().min(1).max(120).nullable().optional(),
    budgetAmount: z.number().int().min(0).nullable().optional(),
    budgetCurrency: z.string().trim().min(3).max(10).optional(),
    sourcePlatform: z.string().trim().min(1).max(64).nullable().optional(),
    status: z.enum(["submitted", "under_review", "cancelled"]).optional(),
    clearRawText: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Minimal satu field harus diisi untuk pembaruan.",
  });

export type UpdateCreatorOfferInput = z.infer<typeof updateCreatorOfferSchema>;

export const createOfferLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(100).optional(),
    expiresAt: z
      .string()
      .datetime({ message: "Format tanggal kedaluwarsa harus ISO-8601." })
      .optional(),
  })
  .strict();

export type CreateOfferLinkInput = z.infer<typeof createOfferLinkSchema>;

export const resolveOfferLinkTokenSchema = z
  .string()
  .trim()
  .min(16, "Token tautan tidak valid.")
  .max(128, "Token tautan tidak valid.");

export const CONTENT_TYPES = ["reels", "story", "feed", "video", "other"] as const;

export const updateOfferExtractionSchema = z
  .object({
    brandName: z.string().trim().min(1).max(120).nullable().optional(),
    contentItems: z
      .array(
        z
          .object({
            type: z.enum(CONTENT_TYPES),
            quantity: z.number().int().min(1).max(100),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    budget: z
      .object({
        amount: z.number().nonnegative().nullable(),
        currency: z.string().trim().min(3).max(10).optional(),
      })
      .strict()
      .optional(),
    budgetAmount: z.number().int().min(0).nullable().optional(),
    deadline: z.string().trim().min(1).max(100).nullable().optional(),
    usageRights: z.string().trim().min(1).max(500).nullable().optional(),
    revisions: z.number().int().min(0).max(50).nullable().optional(),
    paymentTerms: z.string().trim().min(1).max(300).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Minimal satu field ekstraksi harus diisi untuk pembaruan.",
  });

export type UpdateOfferExtractionInput = z.infer<
  typeof updateOfferExtractionSchema
>;

export const brandOfferSubmissionSchema = z
  .object({
    token: resolveOfferLinkTokenSchema,
    brandName: z
      .string()
      .trim()
      .min(1, "Nama brand wajib diisi.")
      .max(120, "Nama brand maksimal 120 karakter."),
    contentType: z.enum(CONTENT_TYPES, {
      errorMap: () => ({
        message:
          "Jenis konten harus salah satu dari reels, story, feed, video, atau other.",
      }),
    }),
    contentQuantity: z
      .number()
      .int("Jumlah konten harus bilangan bulat.")
      .min(1, "Jumlah konten minimal 1.")
      .max(100, "Jumlah konten maksimal 100."),
    budgetAmount: z.number().int().min(0).optional(),
    budgetCurrency: z.string().trim().min(3).max(10).default("IDR"),
    deadline: z.string().trim().max(100).optional(),
    usageRights: z.string().trim().max(500).optional(),
    revisions: z.number().int().min(0).max(50).optional(),
    paymentTerms: z.string().trim().max(300).optional(),
    notes: z
      .string()
      .trim()
      .max(
        OFFER_RAW_TEXT_MAX_LENGTH,
        `Catatan maksimal ${OFFER_RAW_TEXT_MAX_LENGTH} karakter.`,
      )
      .optional(),
  })
  .strict();

export type BrandOfferSubmissionInput = z.infer<
  typeof brandOfferSubmissionSchema
>;

export const brandRespondSchema = z
  .object({
    decision: z.enum(BRAND_RESPONSES, {
      errorMap: () => ({
        message: "Keputusan brand harus agree, negotiate, atau reject.",
      }),
    }),
    message: z
      .string()
      .trim()
      .max(
        OFFER_RAW_TEXT_MAX_LENGTH,
        `Pesan balasan maksimal ${OFFER_RAW_TEXT_MAX_LENGTH} karakter.`,
      )
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.decision === "negotiate" &&
      (!data.message || data.message.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["message"],
        message: "Pesan negosiasi wajib diisi saat memilih negotiate.",
      });
    }
  });

export type BrandRespondInput = z.infer<typeof brandRespondSchema>;
