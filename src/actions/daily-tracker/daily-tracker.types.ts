import { z } from "zod";

import type { ActionResponse } from "@/actions/types";
import {
  deliveryFormSchema,
  purchaseFormSchema,
  validationMessage,
} from "@/lib/customer-validation";

export {
  deliveryFormSchema,
  purchaseFormSchema,
  validationMessage,
  type ActionResponse,
};

const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");

export const milkTypeSchema = z.enum(["COW", "BUFFALO"]);

export const supplierPurchaseFormSchema = purchaseFormSchema.extend({
  milkType: milkTypeSchema,
});

export const undoCustomerDeliverySchema = z.object({
  customerId: z.string().uuid("Invalid customer ID."),
  deliveryDate: isoDateSchema,
});

export const undoSupplierPurchaseSchema = z.object({
  supplierId: z.string().uuid("Invalid supplier ID."),
  purchaseDate: isoDateSchema,
  milkType: milkTypeSchema,
});

export type UndoCustomerDeliveryInput = z.infer<typeof undoCustomerDeliverySchema>;
export type UndoSupplierPurchaseInput = z.infer<typeof undoSupplierPurchaseSchema>;

export type DeliveryFormState = ActionResponse;
export type PurchaseFormState = ActionResponse;
