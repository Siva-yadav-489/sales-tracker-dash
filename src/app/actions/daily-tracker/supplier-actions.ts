"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { invalidateCacheTag } from "@/lib/cache";
import {
  deleteSupplierPurchase,
  upsertSupplierPurchase,
} from "@/lib/suppliers";
import {
  purchaseFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type PurchaseFormState = { error?: string };

export async function upsertSupplierPurchaseAction(
  _: PurchaseFormState,
  formData: FormData,
): Promise<PurchaseFormState> {
  const session = await requireSession();
  const rawStatus = formData.get("status") ?? formData.get("purchaseStatus");
  const status =
    (typeof rawStatus === "string" ? rawStatus.toUpperCase() : rawStatus) ??
    (formData.get("quantity") ? "PURCHASED" : undefined);

  const result = purchaseFormSchema
    .extend({ milkType: z.enum(["COW", "BUFFALO"]) })
    .safeParse({
      supplierId: formData.get("supplierId"),
      purchaseDate: formData.get("purchaseDate"),
      milkType: formData.get("milkType"),
      status,
      quantity: status === "PURCHASED" ? formData.get("quantity") : undefined,
    });

  if (!result.success) {
    console.error("Purchase validation failed:", {
      supplierId: formData.get("supplierId"),
      purchaseDate: formData.get("purchaseDate"),
      status,
      errors: result.error.flatten(),
    });
    return { error: validationMessage(result.error) };
  }

  try {
    await upsertSupplierPurchase(result.data, session.user.id);
    invalidateCacheTag(
      "purchases",
      "statistics",
      `supplier-tracker-${result.data.purchaseDate}`,
    );
    revalidatePath(`/daily-tracker?date=${result.data.purchaseDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    console.error("upsertSupplierPurchase error:", error);
    return {
      error:
        error instanceof Error ? error.message : "Purchase could not be saved.",
    };
  }
}

export async function undoSupplierPurchaseAction(input: {
  supplierId: string;
  purchaseDate: string;
  milkType: "COW" | "BUFFALO";
}): Promise<{ error?: string }> {
  const session = await requireSession();
  try {
    await deleteSupplierPurchase(input, session.user.id);
    invalidateCacheTag(
      "purchases",
      "statistics",
      `supplier-tracker-${input.purchaseDate}`,
    );
    revalidatePath(`/daily-tracker?date=${input.purchaseDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    console.error("undoSupplierPurchase error:", error);
    return {
      error:
        error instanceof Error
          ? error.message
          : "Purchase could not be undone.",
    };
  }
}
