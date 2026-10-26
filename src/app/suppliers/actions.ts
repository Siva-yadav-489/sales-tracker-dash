"use server";

import { revalidatePath } from "next/cache";
import { invalidateCacheTag } from "@/lib/cache";
import {
  addSupplierSubscription,
  createSupplierWithSubscription,
  setSupplierStatus,
  updateSupplier,
} from "@/lib/suppliers";
import {
  supplierFormSchema,
  supplierSubscriptionFormSchema,
  validationMessage,
} from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export type SupplierFormState = { error?: string; supplierId?: string };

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
  await requireSession();
  const supplier = partyInput(formData);
  const subscription = subscriptionInput(formData);
  if (!supplier.success) return { error: validationMessage(supplier.error) };
  if (!subscription.success)
    return { error: validationMessage(subscription.error) };
  try {
    const result = await createSupplierWithSubscription(
      supplier.data,
      subscription.data,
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
  await requireSession();
  const supplier = partyInput(formData);
  if (!supplier.success) return { error: validationMessage(supplier.error) };
  try {
    await updateSupplier(supplierId, supplier.data);
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath("/suppliers");
    revalidatePath(`/suppliers/${supplierId}`);
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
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
  await requireSession();
  const subscription = subscriptionInput(formData);
  if (!subscription.success)
    return { error: validationMessage(subscription.error) };
  try {
    await addSupplierSubscription(supplierId, subscription.data);
    invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
    revalidatePath(`/suppliers/${supplierId}`);
    revalidatePath("/daily-tracker");
    revalidatePath("/dashboard");
    revalidatePath("/statistics");
    return {};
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
) {
  await requireSession();
  await setSupplierStatus(supplierId, status);
  invalidateCacheTag("suppliers", "directory", "purchases", "statistics");
  revalidatePath("/suppliers");
  revalidatePath(`/suppliers/${supplierId}`);
  revalidatePath("/daily-tracker");
  revalidatePath("/dashboard");
  revalidatePath("/statistics");
}
