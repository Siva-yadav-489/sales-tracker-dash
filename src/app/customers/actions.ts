"use server";

import { revalidatePath } from "next/cache";

import { generateSettlementInvoice } from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { invalidateCacheTag } from "@/lib/cache";
import {
  addCustomerSubscription,
  createCustomerWithSubscription,
  getCustomerMonthlyActivity,
  setCustomerStatus,
  updateCustomer,
} from "@/lib/customers";
import {
  customerFormSchema,
  subscriptionFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type FormState = { error?: string; customerId?: string; success?: boolean };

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
  const session = await requireSession();
  const customer = customerInput(formData);
  const subscription = subscriptionInput(formData);

  if (!customer.success) return { error: validationMessage(customer.error) };
  if (!subscription.success) return { error: validationMessage(subscription.error) };

  try {
    const result = await createCustomerWithSubscription(customer.data, subscription.data, session.user.id);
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
  const session = await requireSession();
  const customer = customerInput(formData);
  if (!customer.success) return { error: validationMessage(customer.error) };

  try {
    await updateCustomer(customerId, customer.data, session.user.id);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath("/customers");
    revalidatePath(`/customers/${customerId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, customerId };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Customer could not be updated." };
  }
}

export async function addCustomerSubscriptionAction(
  customerId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireSession();
  const subscription = subscriptionInput(formData);
  if (!subscription.success) return { error: validationMessage(subscription.error) };

  try {
    await addCustomerSubscription(customerId, subscription.data, session.user.id);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath(`/customers/${customerId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, customerId };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Subscription could not be added." };
  }
}

export async function setCustomerStatusAction(
  customerId: string,
  nextStatus: "ACTIVE" | "INACTIVE",
  options?: { generateInvoice?: boolean },
): Promise<{ invoiceId?: string } | void> {
  const session = await requireSession();
  const today = indiaBusinessDate();
  await setCustomerStatus(customerId, nextStatus, today, session.user.id);
  let invoiceId: string | undefined;
  if (nextStatus === "INACTIVE" && options?.generateInvoice) {
    const result = await generateSettlementInvoice("customer", customerId, today, session.user.id);
    invoiceId = result.invoiceId;
  }
  invalidateCacheTag("customers", "directory", "deliveries", "invoices", "statistics");
  revalidatePath("/customers");
  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/daily-tracker");
  revalidatePath("/dashboard");
  revalidatePath("/statistics");
  revalidatePath("/billing");
  revalidatePath("/billing/customers");
  if (invoiceId) {
    revalidatePath(`/billing/customers/${invoiceId}`);
    return { invoiceId };
  }
}

export async function getCustomerMonthlyActivityAction(
  customerId: string,
  year: number,
  month: number,
) {
  const session = await requireSession();
  return getCustomerMonthlyActivity(customerId, year, month, session.user.id);
}
