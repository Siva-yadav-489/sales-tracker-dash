import { pgEnum } from "drizzle-orm/pg-core";

export const partyStatusEnum = pgEnum("party_status", ["ACTIVE", "INACTIVE"]);

export const deliveryStatusEnum = pgEnum("delivery_status", [
  "DELIVERED",
  "SKIPPED",
  "CANCELLED",
]);

export const purchaseStatusEnum = pgEnum("purchase_status", [
  "PURCHASED",
  "SKIPPED",
  "CANCELLED",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "DRAFT",
  "ISSUED",
  "PAID",
  "OVERDUE",
  "CANCELLED",
]);

export const authRoleEnum = pgEnum("auth_role", ["OWNER", "STAFF"]);

export const milkTypeEnum = pgEnum("milk_type", ["COW", "BUFFALO"]);

export const paymentTypeEnum = pgEnum("payment_type", ["CASH", "UPI"]);

export const timePreferenceEnum = pgEnum("time_preference", [
  "MORNING",
  "EVENING",
]);
