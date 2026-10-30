"use server";

import { revalidatePath } from "next/cache";

import { invalidateCacheTag } from "@/lib/cache";
import {
  deleteCustomerDelivery,
  upsertCustomerDelivery,
} from "@/lib/customers";
import {
  deliveryFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type DeliveryFormState = { error?: string };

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
    return { error: validationMessage(result.error) };
  }

  try {
    await upsertCustomerDelivery(result.data, session.user.id);
    invalidateCacheTag(
      "deliveries",
      "statistics",
      `customer-tracker-${result.data.deliveryDate}`,
    );
    revalidatePath(`/daily-tracker?date=${result.data.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    console.error("upsertCustomerDelivery error:", error);
    return {
      error:
        error instanceof Error ? error.message : "Delivery could not be saved.",
    };
  }
}

export async function undoCustomerDeliveryAction(input: {
  customerId: string;
  deliveryDate: string;
}): Promise<{ error?: string }> {
  const session = await requireSession();
  try {
    await deleteCustomerDelivery(input, session.user.id);
    invalidateCacheTag(
      "deliveries",
      "statistics",
      `customer-tracker-${input.deliveryDate}`,
    );
    revalidatePath(`/daily-tracker?date=${input.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    console.error("undoCustomerDelivery error:", error);
    return {
      error:
        error instanceof Error
          ? error.message
          : "Delivery could not be undone.",
    };
  }
}
