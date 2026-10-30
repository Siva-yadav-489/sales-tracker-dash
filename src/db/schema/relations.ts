import { relations } from "drizzle-orm";

import { users } from "./auth";
import { customers } from "./customers";
import { deliveries, purchases } from "./daily-records";
import {
  customerInvoiceItems,
  customerInvoices,
  supplierInvoiceItems,
  supplierInvoices,
} from "./invoices";
import { suppliers } from "./suppliers";
import { customerSubscriptions, supplierSubscriptions } from "./subscriptions";

export const usersRelations = relations(users, ({ many }) => ({
  customers: many(customers),
  suppliers: many(suppliers),
  customerInvoices: many(customerInvoices),
  supplierInvoices: many(supplierInvoices),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(users, {
    fields: [customers.userId],
    references: [users.id],
  }),
  subscriptions: many(customerSubscriptions),
  deliveries: many(deliveries),
  invoices: many(customerInvoices),
}));

export const suppliersRelations = relations(suppliers, ({ one, many }) => ({
  user: one(users, {
    fields: [suppliers.userId],
    references: [users.id],
  }),
  subscriptions: many(supplierSubscriptions),
  purchases: many(purchases),
  invoices: many(supplierInvoices),
}));

export const customerSubscriptionsRelations = relations(
  customerSubscriptions,
  ({ one, many }) => ({
    customer: one(customers, {
      fields: [customerSubscriptions.customerId],
      references: [customers.id],
    }),
    deliveries: many(deliveries),
  }),
);

export const supplierSubscriptionsRelations = relations(
  supplierSubscriptions,
  ({ one, many }) => ({
    supplier: one(suppliers, {
      fields: [supplierSubscriptions.supplierId],
      references: [suppliers.id],
    }),
    purchases: many(purchases),
  }),
);

export const deliveriesRelations = relations(deliveries, ({ one, many }) => ({
  customer: one(customers, {
    fields: [deliveries.customerId],
    references: [customers.id],
  }),
  subscription: one(customerSubscriptions, {
    fields: [deliveries.subscriptionId],
    references: [customerSubscriptions.id],
  }),
  invoiceItems: many(customerInvoiceItems),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [purchases.supplierId],
    references: [suppliers.id],
  }),
  subscription: one(supplierSubscriptions, {
    fields: [purchases.subscriptionId],
    references: [supplierSubscriptions.id],
  }),
  invoiceItems: many(supplierInvoiceItems),
}));

export const customerInvoicesRelations = relations(customerInvoices, ({ one, many }) => ({
  user: one(users, {
    fields: [customerInvoices.userId],
    references: [users.id],
  }),
  customer: one(customers, {
    fields: [customerInvoices.customerId],
    references: [customers.id],
  }),
  items: many(customerInvoiceItems),
}));

export const supplierInvoicesRelations = relations(supplierInvoices, ({ one, many }) => ({
  user: one(users, {
    fields: [supplierInvoices.userId],
    references: [users.id],
  }),
  supplier: one(suppliers, {
    fields: [supplierInvoices.supplierId],
    references: [suppliers.id],
  }),
  items: many(supplierInvoiceItems),
}));

export const customerInvoiceItemsRelations = relations(
  customerInvoiceItems,
  ({ one }) => ({
    invoice: one(customerInvoices, {
      fields: [customerInvoiceItems.invoiceId],
      references: [customerInvoices.id],
    }),
    delivery: one(deliveries, {
      fields: [customerInvoiceItems.deliveryId],
      references: [deliveries.id],
    }),
  }),
);

export const supplierInvoiceItemsRelations = relations(
  supplierInvoiceItems,
  ({ one }) => ({
    invoice: one(supplierInvoices, {
      fields: [supplierInvoiceItems.invoiceId],
      references: [supplierInvoices.id],
    }),
    purchase: one(purchases, {
      fields: [supplierInvoiceItems.purchaseId],
      references: [purchases.id],
    }),
  }),
);
