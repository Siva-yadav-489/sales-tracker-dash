"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { upsertSupplierPurchase } from "@/lib/suppliers";
import { purchaseFormSchema, validationMessage } from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type PurchaseFormState = { error?: string };

export async function upsertSupplierPurchaseAction(_: PurchaseFormState, formData: FormData): Promise<PurchaseFormState> {
  await requireSession(); const status = formData.get("status");
  const result = purchaseFormSchema.extend({ milkType: z.enum(["COW", "BUFFALO"]) }).safeParse({ supplierId: formData.get("supplierId"), purchaseDate: formData.get("purchaseDate"), milkType: formData.get("milkType"), status, quantity: status === "PURCHASED" ? formData.get("quantity") : undefined });
  if (!result.success) return { error: validationMessage(result.error) };
  try { await upsertSupplierPurchase(result.data); revalidatePath("/daily-tracker"); return {}; }
  catch (error) { return { error: error instanceof Error ? error.message : "Purchase could not be saved." }; }
}
