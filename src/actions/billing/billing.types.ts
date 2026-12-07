import { z } from "zod";
import type { ActionResponse } from "@/actions/types";

export type { ActionResponse };

export type InvoiceKind = "customer" | "supplier";
export type GenerateInvoicesKind = InvoiceKind | "all";
export type InvoiceStatusUpdate = "ISSUED" | "PAID" | "CANCELLED";
export type PaymentType = "CASH" | "UPI";

export const generateInvoicesSchema = z.object({
  kind: z.enum(["customer", "supplier", "all"]),
  year: z.coerce.number().int().min(2000, "Invalid year.").max(2100, "Invalid year."),
  month: z.coerce.number().int().min(1, "Invalid month.").max(12, "Invalid month."),
});

export const updateInvoiceStatusSchema = z.object({
  kind: z.enum(["customer", "supplier"]),
  invoiceId: z.string().uuid("Invalid invoice ID."),
  status: z.enum(["ISSUED", "PAID", "CANCELLED"]),
  paymentType: z.enum(["CASH", "UPI"]).optional(),
});

export type GenerateInvoicesResultData = {
  message: string;
  customerCreated: number;
  supplierCreated: number;
  totalCreated: number;
};

export type BillingActionState = ActionResponse<GenerateInvoicesResultData>;

export type MissingDailyRecordsSummary = {
  hasMissing: boolean;
  supplierMissingDaysCount: number;
  customerMissingDaysCount: number;
  supplierMissingDates: string[];
  customerMissingDates: string[];
  supplierNames: string[];
  customerNames: string[];
  earliestDate: string | null;
  earliestTab: "suppliers" | "customers";
  message: string;
};

export type InvoiceTableRow = {
  invoice: {
    id: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
    billableDays: number;
    amount: string;
    status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
    paymentType: "CASH" | "UPI" | null;
    paidAt: Date | null;
  };
  partyName: string;
};

export type InvoiceTabCounts = {
  customerCount: number;
  supplierCount: number;
};

export type EntityInvoiceRow = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billableDays: number;
  amount: string;
  status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paymentType: "CASH" | "UPI" | null;
  paidAt: Date | null;
  dueDate: string | null;
  createdAt: Date;
};
