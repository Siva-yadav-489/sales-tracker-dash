import { z } from "zod";

import type { ActionResponse } from "@/actions/types";
import type { listCustomerTracker } from "./customers.model";
import {
  customerFormSchema,
  subscriptionFormSchema,
  validationMessage,
  type CustomerFormInput,
  type SubscriptionFormInput,
} from "@/lib/customer-validation";

export {
  customerFormSchema,
  subscriptionFormSchema,
  validationMessage,
  type ActionResponse,
  type CustomerFormInput,
  type SubscriptionFormInput,
};

export const customerIdSchema = z.string().uuid("Invalid customer ID.");

export const customerStatusSchema = z.object({
  customerId: customerIdSchema,
  nextStatus: z.enum(["ACTIVE", "INACTIVE"]),
  generateInvoice: z.boolean().optional(),
});

export const customerMonthlyActivitySchema = z.object({
  customerId: customerIdSchema,
  year: z.coerce.number().int().min(2000, "Invalid year.").max(2100, "Invalid year."),
  month: z.coerce.number().int().min(1, "Invalid month.").max(12, "Invalid month."),
});

export type CustomerMutationData = {
  customerId: string;
};

export type CustomerFormState = ActionResponse<CustomerMutationData>;

export type CustomerStatusData = {
  invoiceId?: string;
};

export type CustomerStatusResponse = ActionResponse<CustomerStatusData>;

import type { MonthlyActivityData } from "@/components/directory/monthly-activity-calendar";

export type CustomerStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
export type CustomerSort = "name" | "timePreference" | "status" | "createdAt";

export type CustomerListOptions = {
  query: string;
  status: CustomerStatusFilter;
  timePreference: "ALL" | "MORNING" | "EVENING";
  milkType?: "ALL" | "COW" | "BUFFALO";
  sort: CustomerSort;
  direction: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type UnbilledSummary = {
  hasUnbilled: boolean;
  count: number;
  totalLitres: string;
  totalAmount: string;
  hasExistingInvoice: boolean;
  existingInvoiceId?: string;
};

export type CustomerTrackerRow = Awaited<
  ReturnType<typeof listCustomerTracker>
>[number];

export type CustomerTrackerStatusFilter =
  | "ALL"
  | "UNMARKED"
  | "MARKED"
  | "DELIVERED"
  | "SKIPPED";

export type TrackerSort = "name" | "quantity" | "status" | "timePreference";

export type CustomerTrackerPageOptions = {
  date: string;
  page: number;
  pageSize: number;
  query?: string;
  shift?: "ALL" | "MORNING" | "EVENING";
  status?: CustomerTrackerStatusFilter | string;
  milkType?: "ALL" | "COW" | "BUFFALO" | string;
  sort?: TrackerSort;
  direction?: "asc" | "desc";
};

export type MissedTrackerDate = {
  date: string;
  totalExpected: number;
  totalRecorded: number;
};

export type CustomerMonthlyActivityResponse = ActionResponse<MonthlyActivityData>;
