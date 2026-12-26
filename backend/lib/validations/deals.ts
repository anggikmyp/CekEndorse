import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validations/pagination";
import { DEAL_STATUSES, type DealStatus } from "@/types/domain";

/**
 * Valid deal status state machine transitions (PRD FR-11 & Phase B9.1).
 */
export const ALLOWED_DEAL_TRANSITIONS: Record<DealStatus, readonly DealStatus[]> = {
  negotiating: ["accepted", "rejected", "cancelled"],
  accepted: ["deal_active", "completed", "cancelled"],
  deal_active: ["completed", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};

export function canTransitionDealStatus(from: DealStatus, to: DealStatus): boolean {
  return ALLOWED_DEAL_TRANSITIONS[from].includes(to);
}

export const listDealsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(DEAL_STATUSES).optional(),
});

export type ListDealsQuery = z.infer<typeof listDealsQuerySchema>;

export const updateDealSchema = z
  .object({
    status: z.enum(DEAL_STATUSES).optional(),
    publishDate: z
      .string()
      .datetime({ message: "Format tanggal tayang harus ISO-8601." })
      .nullable()
      .optional(),
    deadline: z
      .string()
      .datetime({ message: "Format tenggat harus ISO-8601." })
      .nullable()
      .optional(),
    usageRights: z.string().trim().min(1).max(500).nullable().optional(),
    revisions: z.number().int().min(0).max(50).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Minimal satu field harus diisi untuk pembaruan deal.",
  });

export type UpdateDealInput = z.infer<typeof updateDealSchema>;
