"use server";

import { revalidatePath } from "next/cache";
import { generateSettlementInvoice } from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { invalidateCacheTag } from "@/lib/cache";
import {
  addSupplierSubscription,
  createSupplierWithSubscription,
  getSupplierMonthlyActivity,
  setSupplierStatus,
  updateSupplier,
} from "@/lib/suppliers";
import {
  supplierFormSchema,
  supplierSubscriptionFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type SupplierFormState = { error?: string; supplierId?: string; success?: boolean };

function partyInput(formData: FormData) {
  return supplierFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    timePreference: formData.get("timePreference") || "MORNING",
  });
}
function subscriptionInput(formData: FormData) {
  return supplierSubscriptionFormSchema.safeParse({
    startDate: formData.get("startDate"),
    costPerLitre: formData.get("costPerLitre"),
    defaultQuantity: formData.get("defaultQuantity"),
    milkType: formData.get("milkType"),
  });
}

export async function createSupplierAction(
  _: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  const session = await requireSession();
  const supplier = partyInput(formData);
  const subscription = subscriptionInput(formData);
  if (!supplier.success) return { error: validationMessage(supplier.error) };
  if (!subscription.success)
    return { error: validationMessage(subscription.error) };
  try {
    const result = await createSupplierWithSubscription(
      supplier.data,
      subscription.data,
      session.user.id,
    );
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath("/suppliers");
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { supplierId: result.id };
  } catch (error) {
    return {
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
  const supplier = partyInput(formData);
  if (!supplier.success) return { error: validationMessage(supplier.error) };
  try {
    await updateSupplier(supplierId, supplier.data, session.user.id);
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath("/suppliers");
    revalidatePath(`/suppliers/${supplierId}`);
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, supplierId };
  } catch (error) {
    return {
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
  const subscription = subscriptionInput(formData);
  if (!subscription.success)
    return { error: validationMessage(subscription.error) };
  try {
    await addSupplierSubscription(supplierId, subscription.data, session.user.id);
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath(`/suppliers/${supplierId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return { success: true, supplierId };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Subscription could not be added.",
    };
  }
}

export async function setSupplierStatusAction(
  supplierId: string,
  status: "ACTIVE" | "INACTIVE",
  options?: { generateInvoice?: boolean },
): Promise<{ invoiceId?: string } | void> {
  const session = await requireSession();
  const today = indiaBusinessDate();
  await setSupplierStatus(supplierId, status, today, session.user.id);
  let invoiceId: string | undefined;
  if (status === "INACTIVE" && options?.generateInvoice) {
    const result = await generateSettlementInvoice("supplier", supplierId, today, session.user.id);
    invoiceId = result.invoiceId;
  }
  invalidateCacheTag("suppliers", "directory", "purchases", "invoices", "statistics");
  revalidatePath("/suppliers");
  revalidatePath(`/suppliers/${supplierId}`);
  revalidatePath("/daily-tracker");
  revalidatePath("/dashboard");
  revalidatePath("/statistics");
  revalidatePath("/billing");
  revalidatePath("/billing/suppliers");
  if (invoiceId) {
    revalidatePath(`/billing/suppliers/${invoiceId}`);
    return { invoiceId };
  }
}

export async function getSupplierMonthlyActivityAction(
  supplierId: string,
  year: number,
  month: number,
) {
  const session = await requireSession();
  return getSupplierMonthlyActivity(supplierId, year, month, session.user.id);
}
