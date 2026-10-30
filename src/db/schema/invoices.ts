import { sql } from "drizzle-orm";
import {
  boolean,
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
import { deliveries, purchases } from "./daily-records";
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
    servicePeriodStart: date("service_period_start", { mode: "string" }).notNull(),
    servicePeriodEnd: date("service_period_end", { mode: "string" }).notNull(),
    billableDays: integer("billable_days").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    isProrated: boolean("is_prorated").default(false).notNull(),
    status: invoiceStatusEnum("status").default("DRAFT").notNull(),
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
    check(
      "customer_invoices_service_period_check",
      sql`${table.servicePeriodStart} <= ${table.servicePeriodEnd}`,
    ),
  ],
);

export const customerInvoiceItems = pgTable(
  "customer_invoice_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => customerInvoices.id),
    deliveryId: uuid("delivery_id")
      .notNull()
      .references(() => deliveries.id),
    serviceDate: date("service_date", { mode: "string" }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  },
  (table) => [
    uniqueIndex("customer_invoice_items_delivery_unique").on(table.deliveryId),
    index("customer_invoice_items_invoice_idx").on(table.invoiceId),
    check("customer_invoice_items_quantity_non_negative", sql`${table.quantity} >= 0`),
    check("customer_invoice_items_unit_price_non_negative", sql`${table.unitPrice} >= 0`),
    check("customer_invoice_items_amount_non_negative", sql`${table.amount} >= 0`),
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
    servicePeriodStart: date("service_period_start", { mode: "string" }).notNull(),
    servicePeriodEnd: date("service_period_end", { mode: "string" }).notNull(),
    billableDays: integer("billable_days").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    cowAmount: numeric("cow_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    buffaloAmount: numeric("buffalo_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    isProrated: boolean("is_prorated").default(false).notNull(),
    status: invoiceStatusEnum("status").default("DRAFT").notNull(),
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
    check(
      "supplier_invoices_service_period_check",
      sql`${table.servicePeriodStart} <= ${table.servicePeriodEnd}`,
    ),
  ],
);

export const supplierInvoiceItems = pgTable(
  "supplier_invoice_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => supplierInvoices.id),
    purchaseId: uuid("purchase_id")
      .notNull()
      .references(() => purchases.id),
    serviceDate: date("service_date", { mode: "string" }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  },
  (table) => [
    uniqueIndex("supplier_invoice_items_purchase_unique").on(table.purchaseId),
    index("supplier_invoice_items_invoice_idx").on(table.invoiceId),
    check("supplier_invoice_items_quantity_non_negative", sql`${table.quantity} >= 0`),
    check("supplier_invoice_items_unit_price_non_negative", sql`${table.unitPrice} >= 0`),
    check("supplier_invoice_items_amount_non_negative", sql`${table.amount} >= 0`),
  ],
);
