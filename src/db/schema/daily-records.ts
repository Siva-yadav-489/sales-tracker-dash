import { check, index, numeric, pgTable, date, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { customers } from "./customers";
import { deliveryStatusEnum, milkTypeEnum, purchaseStatusEnum } from "./enums";
import { suppliers } from "./suppliers";
import { customerSubscriptions, supplierSubscriptions } from "./subscriptions";

export const deliveries = pgTable(
  "deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => customerSubscriptions.id),
    milkType: milkTypeEnum("milk_type").default("COW").notNull(),
    deliveryDate: date("delivery_date", { mode: "string" }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    status: deliveryStatusEnum("status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("deliveries_customer_date_unique").on(table.customerId, table.deliveryDate),
    index("deliveries_date_status_idx").on(table.deliveryDate, table.status),
    check("deliveries_unit_price_non_negative", sql`${table.unitPrice} >= 0`),
    check(
      "deliveries_status_quantity_check",
      sql`(${table.status} = 'DELIVERED' AND ${table.quantity} > 0) OR (${table.status} IN ('SKIPPED', 'CANCELLED') AND ${table.quantity} = 0)`,
    ),
  ],
);

export const purchases = pgTable(
  "purchases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => supplierSubscriptions.id),
    milkType: milkTypeEnum("milk_type").default("COW").notNull(),
    purchaseDate: date("purchase_date", { mode: "string" }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    status: purchaseStatusEnum("status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("purchases_supplier_date_type_unique").on(table.supplierId, table.purchaseDate, table.milkType),
    index("purchases_date_status_idx").on(table.purchaseDate, table.status),
    check("purchases_unit_price_non_negative", sql`${table.unitPrice} >= 0`),
    check(
      "purchases_status_quantity_check",
      sql`(${table.status} = 'PURCHASED' AND ${table.quantity} > 0) OR (${table.status} IN ('SKIPPED', 'CANCELLED') AND ${table.quantity} = 0)`,
    ),
  ],
);
