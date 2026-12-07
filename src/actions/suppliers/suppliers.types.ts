import { z } from "zod";

import type { ActionResponse } from "@/actions/types";
import type { listSupplierTracker } from "./suppliers.model";
import {
  supplierFormSchema,
  supplierSubscriptionFormSchema,
  validationMessage,
  type SupplierFormInput,
  type SupplierSubscriptionFormInput,
} from "@/lib/customer-validation";

export {
  supplierFormSchema,
  supplierSubscriptionFormSchema,
  validationMessage,
  type ActionResponse,
  type SupplierFormInput,
  type SupplierSubscriptionFormInput,
};

export const supplierIdSchema = z.string().uuid("Invalid supplier ID.");

export const supplierStatusSchema = z.object({
  supplierId: supplierIdSchema,
  status: z.enum(["ACTIVE", "INACTIVE"]),
  generateInvoice: z.boolean().optional(),
});

export const supplierMonthlyActivitySchema = z.object({
  supplierId: supplierIdSchema,
  year: z.coerce.number().int().min(2000, "Invalid year.").max(2100, "Invalid year."),
  month: z.coerce.number().int().min(1, "Invalid month.").max(12, "Invalid month."),
});

export type SupplierMutationData = {
  supplierId: string;
};

export type SupplierFormState = ActionResponse<SupplierMutationData>;

export type SupplierStatusData = {
  invoiceId?: string;
};

export type SupplierStatusResponse = ActionResponse<SupplierStatusData>;

import type { MonthlyActivityData } from "@/components/directory/monthly-activity-calendar";
import type { MissedTrackerDate, TrackerSort, UnbilledSummary } from "@/actions/customers/customers.types";

export type SupplierStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
export type SupplierSort = "name" | "timePreference" | "status" | "createdAt";

export type SupplierListOptions = {
  query: string;
  status: SupplierStatusFilter;
  timePreference: "ALL" | "MORNING" | "EVENING";
  milkType?: "ALL" | "COW" | "BUFFALO";
  sort: SupplierSort;
  direction: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type SupplierTrackerRow = Awaited<
  ReturnType<typeof listSupplierTracker>
>[number];

export type SupplierTrackerStatusFilter =
  | "ALL"
  | "UNMARKED"
  | "MARKED"
  | "PURCHASED"
  | "SKIPPED";

export type SupplierTrackerPageOptions = {
  date: string;
  page: number;
  pageSize: number;
  query?: string;
  shift?: "ALL" | "MORNING" | "EVENING";
  status?: SupplierTrackerStatusFilter | string;
  milkType?: "ALL" | "COW" | "BUFFALO" | string;
  sort?: TrackerSort;
  direction?: "asc" | "desc";
};

export type { MissedTrackerDate, TrackerSort, UnbilledSummary };

export type SupplierMonthlyActivityResponse = ActionResponse<MonthlyActivityData>;
