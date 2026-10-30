"use server";

import { revalidatePath } from "next/cache";

import { invalidateCacheTag } from "@/lib/cache";
import { generateInvoices, updateInvoiceStatus } from "@/lib/billing";
import { billingPeriod } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";

export type BillingActionState = { error?: string; message?: string };
type InvoiceKind = "customer" | "supplier";

function parsePeriod(formData: FormData) {
  return billingPeriod(Number(formData.get("year")), Number(formData.get("month")));
}

export async function generateInvoicesAction(kind: InvoiceKind, _: BillingActionState, formData: FormData): Promise<BillingActionState> {
  const session = await requireSession();
  try {
    const period = parsePeriod(formData);
    const created = await generateInvoices(kind, period.year, period.month, session.user.id);
    invalidateCacheTag("invoices", "statistics");
    const path = kind === "customer" ? "/billing/customers" : "/billing/suppliers";
    revalidatePath(path);
    revalidatePath("/billing");
    revalidatePath("/dashboard");
    return { message: created ? `${created} invoice${created === 1 ? "" : "s"} generated.` : "No eligible new invoices to generate." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invoices could not be generated." };
  }
}

export async function updateInvoiceStatusAction(
  kind: InvoiceKind,
  invoiceId: string,
  status: "ISSUED" | "PAID" | "CANCELLED",
  paymentType?: "CASH" | "UPI"
) {
  const session = await requireSession();
  await updateInvoiceStatus(kind, invoiceId, status, paymentType, session.user.id);
  invalidateCacheTag("invoices", "statistics");
  const path = kind === "customer" ? "/billing/customers" : "/billing/suppliers";
  revalidatePath(path);
  revalidatePath("/billing");
  revalidatePath("/dashboard");
  revalidatePath(`${path}/${invoiceId}`);
}

