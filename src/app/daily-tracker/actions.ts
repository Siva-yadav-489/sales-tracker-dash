"use server";

import { revalidatePath } from "next/cache";

import { invalidateCacheTag } from "@/lib/cache";
import { deleteCustomerDelivery, upsertCustomerDelivery } from "@/lib/customers";
import { deliveryFormSchema, validationMessage } from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type DeliveryFormState = { error?: string };

export async function upsertCustomerDeliveryAction(
  _: DeliveryFormState,
  formData: FormData,
): Promise<DeliveryFormState> {
  await requireSession();
  const status = formData.get("status");
  const result = deliveryFormSchema.safeParse({
    customerId: formData.get("customerId"),
    deliveryDate: formData.get("deliveryDate"),
    status,
    quantity: status === "DELIVERED" ? formData.get("quantity") : undefined,
  });

  if (!result.success) return { error: validationMessage(result.error) };

  try {
    await upsertCustomerDelivery(result.data);
    invalidateCacheTag("deliveries", "statistics", `customer-tracker-${result.data.deliveryDate}`);
    revalidatePath(`/daily-tracker?date=${result.data.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Delivery could not be saved." };
  }
}

export async function undoCustomerDeliveryAction(input: {
  customerId: string;
  deliveryDate: string;
}): Promise<{ error?: string }> {
  await requireSession();
  try {
    await deleteCustomerDelivery(input);
    invalidateCacheTag("deliveries", "statistics", `customer-tracker-${input.deliveryDate}`);
    revalidatePath(`/daily-tracker?date=${input.deliveryDate}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Delivery could not be undone." };
  }
}
