"use server";

import { revalidatePath } from "next/cache";

import { indiaBusinessDate } from "@/lib/billing-utils";
import { invalidateCacheTag } from "@/lib/cache";
import { requireSession } from "@/lib/require-session";
import {
  addCustomerSubscriptionInDb,
  createCustomerWithSubscriptionInDb,
  getCustomerMonthlyActivityInDb,
  setCustomerStatusInDb,
  updateCustomerInDb,
} from "./customers.model";
import { zodFieldErrors } from "@/lib/customer-validation";
import {
  customerFormSchema,
  customerIdSchema,
  customerMonthlyActivitySchema,
  customerStatusSchema,
  subscriptionFormSchema,
  validationMessage,
  type CustomerFormState,
  type CustomerMonthlyActivityResponse,
  type CustomerStatusResponse,
} from "./customers.types";

function parseCustomerInput(formData: FormData) {
  return customerFormSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    address: formData.get("address") ?? "",
    milkType: formData.get("milkType") ?? "",
    timePreference: formData.get("timePreference") || "EVENING",
  });
}

function parseSubscriptionInput(formData: FormData) {
  return subscriptionFormSchema.safeParse({
    startDate: formData.get("startDate") ?? "",
    costPerLitre: formData.get("costPerLitre") ?? "",
    defaultQuantity: formData.get("defaultQuantity") ?? "",
  });
}

function subscriptionErrorToFieldErrors(message: string): Record<string, string> | undefined {
  if (
    message.includes("start after the latest subscription") ||
    message.includes("overlaps an existing subscription")
  ) {
    return { startDate: message };
  }
  return undefined;
}

export async function createCustomerAction(
  _: CustomerFormState,
  formData: FormData,
): Promise<CustomerFormState> {
  const session = await requireSession();
  const customer = parseCustomerInput(formData);
  const subscription = parseSubscriptionInput(formData);

  if (!customer.success || !subscription.success) {
    const fieldErrors = {
      ...(customer.success ? {} : zodFieldErrors(customer.error)),
      ...(subscription.success ? {} : zodFieldErrors(subscription.error)),
    };
    const error = !customer.success
      ? validationMessage(customer.error)
      : validationMessage(subscription.error!);
    return { success: false, error, fieldErrors };
  }

  try {
    const result = await createCustomerWithSubscriptionInDb(
      customer.data,
      subscription.data,
      session.user.id,
    );
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath("/customers");
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { customerId: result.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Customer could not be created.",
    };
  }
}

export async function updateCustomerAction(
  customerId: string,
  _: CustomerFormState,
  formData: FormData,
): Promise<CustomerFormState> {
  const session = await requireSession();
  const parsedId = customerIdSchema.safeParse(customerId);
  if (!parsedId.success) {
    return { success: false, error: validationMessage(parsedId.error) };
  }

  const customer = parseCustomerInput(formData);
  if (!customer.success) {
    return {
      success: false,
      error: validationMessage(customer.error),
      fieldErrors: zodFieldErrors(customer.error),
    };
  }

  try {
    await updateCustomerInDb(parsedId.data, customer.data, session.user.id);
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath("/customers");
    revalidatePath(`/customers/${parsedId.data}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { customerId: parsedId.data } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Customer could not be updated.",
    };
  }
}

export async function addCustomerSubscriptionAction(
  customerId: string,
  _: CustomerFormState,
  formData: FormData,
): Promise<CustomerFormState> {
  const session = await requireSession();
  const parsedId = customerIdSchema.safeParse(customerId);
  if (!parsedId.success) {
    return { success: false, error: validationMessage(parsedId.error) };
  }

  const subscription = parseSubscriptionInput(formData);
  if (!subscription.success) {
    return {
      success: false,
      error: validationMessage(subscription.error),
      fieldErrors: zodFieldErrors(subscription.error),
    };
  }

  try {
    await addCustomerSubscriptionInDb(
      parsedId.data,
      subscription.data,
      session.user.id,
    );
    invalidateCacheTag("customers", "directory", "deliveries", "statistics");
    revalidatePath(`/customers/${parsedId.data}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { customerId: parsedId.data } };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Subscription could not be added.";
    return {
      success: false,
      error: message,
      fieldErrors: subscriptionErrorToFieldErrors(message),
    };
  }
}

export async function setCustomerStatusAction(
  customerId: string,
  nextStatus: "ACTIVE" | "INACTIVE",
  options?: { generateInvoice?: boolean },
): Promise<CustomerStatusResponse> {
  const session = await requireSession();

  const parsed = customerStatusSchema.safeParse({
    customerId,
    nextStatus,
    generateInvoice: options?.generateInvoice,
  });

  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    const today = indiaBusinessDate();
    const result = await setCustomerStatusInDb(
      parsed.data.customerId,
      parsed.data.nextStatus,
      today,
      session.user.id,
      parsed.data.generateInvoice,
    );

    invalidateCacheTag(
      "customers",
      "directory",
      "deliveries",
      "invoices",
      "statistics",
    );
    revalidatePath("/customers");
    revalidatePath(`/customers/${parsed.data.customerId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    revalidatePath("/billing");
    revalidatePath("/billing/customers");

    if (result.invoiceId) {
      revalidatePath(`/billing/customers/${result.invoiceId}`);
    }

    return {
      success: true,
      data: result.invoiceId ? { invoiceId: result.invoiceId } : {},
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Customer status could not be updated.",
    };
  }
}

export async function getCustomerMonthlyActivityAction(
  customerId: string,
  year: number,
  month: number,
): Promise<CustomerMonthlyActivityResponse> {
  const session = await requireSession();

  const parsed = customerMonthlyActivitySchema.safeParse({
    customerId,
    year,
    month,
  });

  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    const data = await getCustomerMonthlyActivityInDb(
      parsed.data.customerId,
      parsed.data.year,
      parsed.data.month,
      session.user.id,
    );
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Monthly activity could not be loaded.",
    };
  }
}
