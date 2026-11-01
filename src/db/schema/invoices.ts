import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth";
import { customers } from "./customers";
import { invoiceStatusEnum, paymentTypeEnum } from "./enums";
import { suppliers } from "./suppliers";

export const customerInvoices = pgTable(
  "customer_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    billingPeriodStart: date("billing_period_start", { mode: "string" }).notNull(),
    billingPeriodEnd: date("billing_period_end", { mode: "string" }).notNull(),
    billableDays: integer("billable_days").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    status: invoiceStatusEnum("status").default("ISSUED").notNull(),
    paymentType: paymentTypeEnum("payment_type"),
    dueDate: date("due_date", { mode: "string" }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("customer_invoices_billing_period_unique").on(
      table.customerId,
      table.billingPeriodStart,
      table.billingPeriodEnd,
    ),
    index("customer_invoices_user_idx").on(table.userId),
    index("customer_invoices_period_status_idx").on(
      table.billingPeriodStart,
      table.billingPeriodEnd,
      table.status,
    ),
    check("customer_invoices_amount_non_negative", sql`${table.amount} >= 0`),
    check("customer_invoices_billable_days_non_negative", sql`${table.billableDays} >= 0`),
    check(
      "customer_invoices_billing_period_check",
      sql`${table.billingPeriodStart} <= ${table.billingPeriodEnd}`,
    ),
  ],
);

export const supplierInvoices = pgTable(
  "supplier_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    billingPeriodStart: date("billing_period_start", { mode: "string" }).notNull(),
    billingPeriodEnd: date("billing_period_end", { mode: "string" }).notNull(),
    billableDays: integer("billable_days").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    cowAmount: numeric("cow_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    buffaloAmount: numeric("buffalo_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    status: invoiceStatusEnum("status").default("ISSUED").notNull(),
    paymentType: paymentTypeEnum("payment_type"),
    dueDate: date("due_date", { mode: "string" }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("supplier_invoices_billing_period_unique").on(
      table.supplierId,
      table.billingPeriodStart,
      table.billingPeriodEnd,
    ),
    index("supplier_invoices_user_idx").on(table.userId),
    index("supplier_invoices_period_status_idx").on(
      table.billingPeriodStart,
      table.billingPeriodEnd,
      table.status,
    ),
    check("supplier_invoices_amount_non_negative", sql`${table.amount} >= 0`),
    check("supplier_invoices_billable_days_non_negative", sql`${table.billableDays} >= 0`),
    check(
      "supplier_invoices_billing_period_check",
      sql`${table.billingPeriodStart} <= ${table.billingPeriodEnd}`,
    ),
  ],
);
