"use server";

import { revalidatePath } from "next/cache";

import { invalidateCacheTag } from "@/lib/cache";
import {
  addCustomerSubscription,
  createCustomerWithSubscription,
  setCustomerStatus,
  updateCustomer,
} from "@/lib/customers";
import {
  customerFormSchema,
  subscriptionFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type FormState = { error?: string; customerId?: string };

function customerInput(formData: FormData) {
  return customerFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    milkType: formData.get("milkType"),
    timePreference: formData.get("timePreference") || "EVENING",
  });
}

function subscriptionInput(formData: FormData) {
  return subscriptionFormSchema.safeParse({
    startDate: formData.get("startDate"),
    costPerLitre: formData.get("costPerLitre"),
    defaultQuantity: formData.get("defaultQuantity"),
  });
}

export async function createCustomerAction(_: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const customer = customerInput(formData);
  const subscription = subscriptionInput(formData);

  if (!customer.success) return { error: validationMessage(customer.error) };
  if (!subscription.success) return { error: validationMessage(subscription.error) };

  try {
    const result = await createCustomerWithSubscription(customer.data, subscription.data);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath("/customers");
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { customerId: result.id };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Customer could not be created." };
  }
}

export async function updateCustomerAction(
  customerId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const customer = customerInput(formData);
  if (!customer.success) return { error: validationMessage(customer.error) };

  try {
    await updateCustomer(customerId, customer.data);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath("/customers");
    revalidatePath(`/customers/${customerId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Customer could not be updated." };
  }
}

export async function addCustomerSubscriptionAction(
  customerId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const subscription = subscriptionInput(formData);
  if (!subscription.success) return { error: validationMessage(subscription.error) };

  try {
    await addCustomerSubscription(customerId, subscription.data);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath(`/customers/${customerId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Subscription could not be added." };
  }
}

export async function setCustomerStatusAction(customerId: string, nextStatus: "ACTIVE" | "INACTIVE") {
  await requireSession();
  await setCustomerStatus(customerId, nextStatus);
  invalidateCacheTag("customers", "directory", "deliveries", "statistics");
  revalidatePath("/customers");
  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/daily-tracker");
  revalidatePath("/dashboard");
  revalidatePath("/statistics");
}
