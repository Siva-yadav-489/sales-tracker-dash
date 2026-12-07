"use server";

import { revalidatePath } from "next/cache";

import { billingPeriod } from "@/lib/billing-utils";
import { invalidateCacheTag } from "@/lib/cache";
import { requireSession } from "@/lib/require-session";
import { generateInvoicesInDb, updateInvoiceStatusInDb } from "./billing.model";
import {
  generateInvoicesSchema,
  updateInvoiceStatusSchema,
  type ActionResponse,
  type BillingActionState,
  type GenerateInvoicesKind,
  type InvoiceKind,
  type InvoiceStatusUpdate,
  type PaymentType,
} from "./billing.types";

export async function generateInvoicesAction(
  kind: GenerateInvoicesKind,
  _: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await requireSession();

  const parsed = generateInvoicesSchema.safeParse({
    kind,
    year: formData.get("year"),
    month: formData.get("month"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid billing period.",
    };
  }

  try {
    const period = billingPeriod(parsed.data.year, parsed.data.month);
    const result = await generateInvoicesInDb(
      parsed.data.kind,
      period.year,
      period.month,
      session.user.id,
    );

    invalidateCacheTag("invoices", "statistics");
    revalidatePath("/billing/customers");
    revalidatePath("/billing/suppliers");
    revalidatePath("/billing");
    revalidatePath("/dashboard");

    let message: string;
    if (result.totalCreated === 0) {
      message = "No eligible new invoices to generate for this period.";
    } else if (parsed.data.kind === "all") {
      message = `Successfully generated ${result.customerCreated} customer and ${result.supplierCreated} supplier invoices.`;
    } else {
      const count =
        parsed.data.kind === "customer"
          ? result.customerCreated
          : result.supplierCreated;
      message = `${count} ${parsed.data.kind} ${count === 1 ? "invoice" : "invoices"} generated.`;
    }

    return {
      success: true,
      data: {
        message,
        customerCreated: result.customerCreated,
        supplierCreated: result.supplierCreated,
        totalCreated: result.totalCreated,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Invoices could not be generated.",
    };
  }
}

export async function updateInvoiceStatusAction(
  kind: InvoiceKind,
  invoiceId: string,
  status: InvoiceStatusUpdate,
  paymentType?: PaymentType,
): Promise<ActionResponse> {
  const session = await requireSession();

  const parsed = updateInvoiceStatusSchema.safeParse({
    kind,
    invoiceId,
    status,
    paymentType,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid invoice update.",
    };
  }

  try {
    await updateInvoiceStatusInDb(
      parsed.data.kind,
      parsed.data.invoiceId,
      parsed.data.status,
      parsed.data.paymentType,
      session.user.id,
    );

    invalidateCacheTag("invoices", "statistics");
    const path =
      parsed.data.kind === "customer"
        ? "/billing/customers"
        : "/billing/suppliers";
    revalidatePath(path);
    revalidatePath("/billing");
    revalidatePath("/dashboard");
    revalidatePath(`${path}/${parsed.data.invoiceId}`);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Invoice status could not be updated.",
    };
  }
}
