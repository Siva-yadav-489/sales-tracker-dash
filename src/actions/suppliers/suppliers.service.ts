"use server";

import { revalidatePath } from "next/cache";

import { indiaBusinessDate } from "@/lib/billing-utils";
import { invalidateCacheTag } from "@/lib/cache";
import { requireSession } from "@/lib/require-session";
import {
  addSupplierSubscriptionInDb,
  createSupplierWithSubscriptionInDb,
  getSupplierMonthlyActivityInDb,
  setSupplierStatusInDb,
  updateSupplierInDb,
} from "./suppliers.model";
import { zodFieldErrors } from "@/lib/customer-validation";
import {
  supplierFormSchema,
  supplierIdSchema,
  supplierMonthlyActivitySchema,
  supplierStatusSchema,
  supplierSubscriptionFormSchema,
  validationMessage,
  type SupplierFormState,
  type SupplierMonthlyActivityResponse,
  type SupplierStatusResponse,
} from "./suppliers.types";

function parsePartyInput(formData: FormData) {
  return supplierFormSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    address: formData.get("address") ?? "",
    timePreference: formData.get("timePreference") || "MORNING",
  });
}

function parseSubscriptionInput(formData: FormData) {
  return supplierSubscriptionFormSchema.safeParse({
    startDate: formData.get("startDate") ?? "",
    costPerLitre: formData.get("costPerLitre") ?? "",
    defaultQuantity: formData.get("defaultQuantity") ?? "",
    milkType: formData.get("milkType") ?? "",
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

export async function createSupplierAction(
  _: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  const session = await requireSession();
  const supplier = parsePartyInput(formData);
  const subscription = parseSubscriptionInput(formData);

  if (!supplier.success || !subscription.success) {
    const fieldErrors = {
      ...(supplier.success ? {} : zodFieldErrors(supplier.error)),
      ...(subscription.success ? {} : zodFieldErrors(subscription.error)),
    };
    const error = !supplier.success
      ? validationMessage(supplier.error)
      : validationMessage(subscription.error!);
    return { success: false, error, fieldErrors };
  }

  try {
    const result = await createSupplierWithSubscriptionInDb(
      supplier.data,
      subscription.data,
      session.user.id,
    );
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath("/suppliers");
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { supplierId: result.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Supplier could not be created.",
    };
  }
}

export async function updateSupplierAction(
  supplierId: string,
  _: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  const session = await requireSession();
  const parsedId = supplierIdSchema.safeParse(supplierId);
  if (!parsedId.success) {
    return { success: false, error: validationMessage(parsedId.error) };
  }

  const supplier = parsePartyInput(formData);
  if (!supplier.success) {
    return {
      success: false,
      error: validationMessage(supplier.error),
      fieldErrors: zodFieldErrors(supplier.error),
    };
  }

  try {
    await updateSupplierInDb(parsedId.data, supplier.data, session.user.id);
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath("/suppliers");
    revalidatePath(`/suppliers/${parsedId.data}`);
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { supplierId: parsedId.data } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Supplier could not be updated.",
    };
  }
}

export async function addSupplierSubscriptionAction(
  supplierId: string,
  _: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  const session = await requireSession();
  const parsedId = supplierIdSchema.safeParse(supplierId);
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
    await addSupplierSubscriptionInDb(
      parsedId.data,
      subscription.data,
      session.user.id,
    );
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath(`/suppliers/${parsedId.data}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, data: { supplierId: parsedId.data } };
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

export async function setSupplierStatusAction(
  supplierId: string,
  status: "ACTIVE" | "INACTIVE",
  options?: { generateInvoice?: boolean },
): Promise<SupplierStatusResponse> {
  const session = await requireSession();

  const parsed = supplierStatusSchema.safeParse({
    supplierId,
    status,
    generateInvoice: options?.generateInvoice,
  });

  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    const today = indiaBusinessDate();
    const result = await setSupplierStatusInDb(
      parsed.data.supplierId,
      parsed.data.status,
      today,
      session.user.id,
      parsed.data.generateInvoice,
    );

    invalidateCacheTag(
      "suppliers",
      "directory",
      "purchases",
      "invoices",
      "statistics",
    );
    revalidatePath("/suppliers");
    revalidatePath(`/suppliers/${parsed.data.supplierId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    revalidatePath("/billing");
    revalidatePath("/billing/suppliers");

    if (result.invoiceId) {
      revalidatePath(`/billing/suppliers/${result.invoiceId}`);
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
          : "Supplier status could not be updated.",
    };
  }
}

export async function getSupplierMonthlyActivityAction(
  supplierId: string,
  year: number,
  month: number,
): Promise<SupplierMonthlyActivityResponse> {
  const session = await requireSession();

  const parsed = supplierMonthlyActivitySchema.safeParse({
    supplierId,
    year,
    month,
  });

  if (!parsed.success) {
    return { success: false, error: validationMessage(parsed.error) };
  }

  try {
    const data = await getSupplierMonthlyActivityInDb(
      parsed.data.supplierId,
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
