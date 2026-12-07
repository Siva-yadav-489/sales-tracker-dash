"use server";

import { revalidatePath } from "next/cache";

import { invalidateCacheTag } from "@/lib/cache";
import { requireSession } from "@/lib/require-session";
import {
  deleteCustomerDeliveryInDb,
  deleteSupplierPurchaseInDb,
  upsertCustomerDeliveryInDb,
  upsertSupplierPurchaseInDb,
} from "./daily-tracker.model";
import {
  deliveryFormSchema,
  supplierPurchaseFormSchema,
  undoCustomerDeliverySchema,
  undoSupplierPurchaseSchema,
  validationMessage,
  type ActionResponse,
  type DeliveryFormState,
  type PurchaseFormState,
  type UndoCustomerDeliveryInput,
  type UndoSupplierPurchaseInput,
} from "./daily-tracker.types";

export async function upsertCustomerDeliveryAction(
  _: DeliveryFormState,
  formData: FormData,
): Promise<DeliveryFormState> {
  const session = await requireSession();
  const rawStatus = formData.get("status") ?? formData.get("deliveryStatus");
  const status =
    (typeof rawStatus === "string" ? rawStatus.toUpperCase() : rawStatus) ??
    (formData.get("quantity") ? "DELIVERED" : undefined);

  const result = deliveryFormSchema.safeParse({
    customerId: formData.get("customerId"),
    deliveryDate: formData.get("deliveryDate"),
    status,
    quantity: status === "DELIVERED" ? formData.get("quantity") : undefined,
  });

  if (!result.success) {
    console.error("Delivery validation failed:", {
      customerId: formData.get("customerId"),
      deliveryDate: formData.get("deliveryDate"),
      status,
      errors: result.error.flatten(),
    });
    return { success: false, error: validationMessage(result.error) };
  }

  try {
    await upsertCustomerDeliveryInDb(result.data, session.user.id);
    invalidateCacheTag(
      "deliveries",
      "statistics",
      `customer-tracker-${result.data.deliveryDate}`,
    );
    revalidatePath(`/daily-tracker?date=${result.data.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true };
  } catch (error) {
    console.error("upsertCustomerDelivery error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Delivery could not be saved.",
    };
  }
}

export async function undoCustomerDeliveryAction(
  input: UndoCustomerDeliveryInput,
): Promise<ActionResponse> {
  const session = await requireSession();

  const parsed = undoCustomerDeliverySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    await deleteCustomerDeliveryInDb(parsed.data, session.user.id);
    invalidateCacheTag(
      "deliveries",
      "statistics",
      `customer-tracker-${parsed.data.deliveryDate}`,
    );
    revalidatePath(`/daily-tracker?date=${parsed.data.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true };
  } catch (error) {
    console.error("undoCustomerDelivery error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Delivery could not be undone.",
    };
  }
}

export async function upsertSupplierPurchaseAction(
  _: PurchaseFormState,
  formData: FormData,
): Promise<PurchaseFormState> {
  const session = await requireSession();
  const rawStatus = formData.get("status") ?? formData.get("purchaseStatus");
  const status =
    (typeof rawStatus === "string" ? rawStatus.toUpperCase() : rawStatus) ??
    (formData.get("quantity") ? "PURCHASED" : undefined);

  const result = supplierPurchaseFormSchema.safeParse({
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
    return { success: false, error: validationMessage(result.error) };
  }

  try {
    await upsertSupplierPurchaseInDb(result.data, session.user.id);
    invalidateCacheTag(
      "purchases",
      "statistics",
      `supplier-tracker-${result.data.purchaseDate}`,
    );
    revalidatePath(`/daily-tracker?date=${result.data.purchaseDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true };
  } catch (error) {
    console.error("upsertSupplierPurchase error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Purchase could not be saved.",
    };
  }
}

export async function undoSupplierPurchaseAction(
  input: UndoSupplierPurchaseInput,
): Promise<ActionResponse> {
  const session = await requireSession();

  const parsed = undoSupplierPurchaseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    await deleteSupplierPurchaseInDb(parsed.data, session.user.id);
    invalidateCacheTag(
      "purchases",
      "statistics",
      `supplier-tracker-${parsed.data.purchaseDate}`,
    );
    revalidatePath(`/daily-tracker?date=${parsed.data.purchaseDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true };
  } catch (error) {
    console.error("undoSupplierPurchase error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Purchase could not be undone.",
    };
  }
}
