import { sql } from "drizzle-orm";
import { check, date, index, numeric, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

import { customers } from "./customers";
import { suppliers } from "./suppliers";
import { milkTypeEnum } from "./enums";

export const customerSubscriptions = pgTable(
  "customer_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    costPerLitre: numeric("cost_per_litre", { precision: 14, scale: 2 }).notNull(),
    defaultQuantity: numeric("default_quantity", { precision: 10, scale: 3 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    index("customer_subscriptions_customer_start_idx").on(
      table.customerId,
      table.startDate,
    ),
    check(
      "customer_subscriptions_cost_per_litre_non_negative",
      sql`${table.costPerLitre} >= 0`,
    ),
    check(
      "customer_subscriptions_default_quantity_positive",
      sql`${table.defaultQuantity} > 0`,
    ),
    check(
      "customer_subscriptions_date_range_check",
      sql`${table.endDate} IS NULL OR ${table.startDate} <= ${table.endDate}`,
    ),
  ],
);

export const supplierSubscriptions = pgTable(
  "supplier_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    milkType: milkTypeEnum("milk_type").default("COW").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    costPerLitre: numeric("cost_per_litre", { precision: 14, scale: 2 }).notNull(),
    defaultQuantity: numeric("default_quantity", { precision: 10, scale: 3 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    index("supplier_subscriptions_supplier_start_idx").on(
      table.supplierId,
      table.milkType,
      table.startDate,
    ),
    check(
      "supplier_subscriptions_cost_per_litre_non_negative",
      sql`${table.costPerLitre} >= 0`,
    ),
    check(
      "supplier_subscriptions_default_quantity_positive",
      sql`${table.defaultQuantity} > 0`,
    ),
    check(
      "supplier_subscriptions_date_range_check",
      sql`${table.endDate} IS NULL OR ${table.startDate} <= ${table.endDate}`,
    ),
  ],
);
