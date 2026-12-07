import { and, eq, gte, isNull, lte, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  customerInvoices,
  customers,
  customerSubscriptions,
  deliveries,
  purchases,
  supplierInvoices,
  suppliers,
  supplierSubscriptions,
} from "@/db/schema";
import type {
  UndoCustomerDeliveryInput,
  UndoSupplierPurchaseInput,
} from "./daily-tracker.types";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

export async function upsertCustomerDeliveryInDb(
  input: {
    customerId: string;
    deliveryDate: string;
    status: "DELIVERED" | "SKIPPED";
    quantity?: string;
  },
  userId: string,
) {
  assertUserId(userId);

  const existingInvoice = await db.query.customerInvoices.findFirst({
    columns: { id: true },
    where: and(
      eq(customerInvoices.customerId, input.customerId),
      eq(customerInvoices.userId, userId),
      lte(customerInvoices.billingPeriodStart, input.deliveryDate),
      gte(customerInvoices.billingPeriodEnd, input.deliveryDate),
      sql`${customerInvoices.status} != 'CANCELLED'`,
    ),
  });

  if (existingInvoice) {
    throw new Error(
      "Deliveries for this date cannot be modified because an invoice has already been generated.",
    );
  }

  const customer = await db.query.customers.findFirst({
    columns: {
      id: true,
      milkType: true,
    },
    where: and(eq(customers.id, input.customerId), eq(customers.userId, userId)),
    with: {
      subscriptions: {
        columns: {
          id: true,
          defaultQuantity: true,
          costPerLitre: true,
        },
        where: and(
          lte(customerSubscriptions.startDate, input.deliveryDate),
          or(
            isNull(customerSubscriptions.endDate),
            gte(customerSubscriptions.endDate, input.deliveryDate),
          ),
        ),
        limit: 1,
      },
    },
  });

  const activeSub = customer?.subscriptions[0];
  if (!customer || !activeSub) {
    throw new Error(
      "Active subscription required for this date, or access denied.",
    );
  }

  const quantity =
    input.status === "DELIVERED"
      ? (input.quantity ?? activeSub.defaultQuantity)
      : "0";

  await db
    .insert(deliveries)
    .values({
      customerId: customer.id,
      subscriptionId: activeSub.id,
      deliveryDate: input.deliveryDate,
      quantity,
      unitPrice: activeSub.costPerLitre,
      milkType: customer.milkType,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: [deliveries.customerId, deliveries.deliveryDate],
      set: {
        subscriptionId: activeSub.id,
        quantity,
        unitPrice: activeSub.costPerLitre,
        milkType: customer.milkType,
        status: input.status,
      },
    });
}

export async function deleteCustomerDeliveryInDb(
  input: UndoCustomerDeliveryInput,
  userId: string,
) {
  assertUserId(userId);

  const customer = await db.query.customers.findFirst({
    columns: { id: true },
    where: and(eq(customers.id, input.customerId), eq(customers.userId, userId)),
    with: {
      invoices: {
        columns: { id: true },
        where: and(
          eq(customerInvoices.userId, userId),
          lte(customerInvoices.billingPeriodStart, input.deliveryDate),
          gte(customerInvoices.billingPeriodEnd, input.deliveryDate),
          sql`${customerInvoices.status} != 'CANCELLED'`,
        ),
        limit: 1,
      },
      deliveries: {
        columns: { id: true },
        where: eq(deliveries.deliveryDate, input.deliveryDate),
        limit: 1,
      },
    },
  });

  if (!customer) {
    throw new Error("Customer not found or access denied.");
  }

  if (customer.invoices.length > 0) {
    throw new Error(
      "Cannot undo: this delivery is part of a generated invoice.",
    );
  }

  const existingDelivery = customer.deliveries[0];
  if (!existingDelivery) return;

  await db.delete(deliveries).where(eq(deliveries.id, existingDelivery.id));
}

export async function upsertSupplierPurchaseInDb(
  input: {
    supplierId: string;
    purchaseDate: string;
    milkType: "COW" | "BUFFALO";
    status: "PURCHASED" | "SKIPPED";
    quantity?: string;
  },
  userId: string,
) {
  assertUserId(userId);

  const existingInvoice = await db.query.supplierInvoices.findFirst({
    columns: { id: true },
    where: and(
      eq(supplierInvoices.supplierId, input.supplierId),
      eq(supplierInvoices.userId, userId),
      lte(supplierInvoices.billingPeriodStart, input.purchaseDate),
      gte(supplierInvoices.billingPeriodEnd, input.purchaseDate),
      sql`${supplierInvoices.status} != 'CANCELLED'`,
    ),
  });

  if (existingInvoice) {
    throw new Error(
      "Purchases for this date cannot be modified because an invoice has already been generated.",
    );
  }

  const supplier = await db.query.suppliers.findFirst({
    columns: { id: true },
    where: and(eq(suppliers.id, input.supplierId), eq(suppliers.userId, userId)),
    with: {
      subscriptions: {
        columns: {
          id: true,
          defaultQuantity: true,
          costPerLitre: true,
          milkType: true,
        },
        where: and(
          eq(supplierSubscriptions.milkType, input.milkType),
          lte(supplierSubscriptions.startDate, input.purchaseDate),
          or(
            isNull(supplierSubscriptions.endDate),
            gte(supplierSubscriptions.endDate, input.purchaseDate),
          ),
        ),
        limit: 1,
      },
    },
  });

  const activeSub = supplier?.subscriptions[0];
  if (!supplier || !activeSub) {
    throw new Error(
      "An active subscription is required for this supplier and date.",
    );
  }

  const quantity =
    input.status === "PURCHASED"
      ? (input.quantity ?? activeSub.defaultQuantity)
      : "0";

  await db
    .insert(purchases)
    .values({
      supplierId: supplier.id,
      subscriptionId: activeSub.id,
      purchaseDate: input.purchaseDate,
      quantity,
      unitPrice: activeSub.costPerLitre,
      milkType: activeSub.milkType,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: [purchases.supplierId, purchases.purchaseDate, purchases.milkType],
      set: {
        subscriptionId: activeSub.id,
        quantity,
        unitPrice: activeSub.costPerLitre,
        status: input.status,
      },
    });
}

export async function deleteSupplierPurchaseInDb(
  input: UndoSupplierPurchaseInput,
  userId: string,
) {
  assertUserId(userId);

  const supplier = await db.query.suppliers.findFirst({
    columns: { id: true },
    where: and(eq(suppliers.id, input.supplierId), eq(suppliers.userId, userId)),
    with: {
      invoices: {
        columns: { id: true },
        where: and(
          lte(supplierInvoices.billingPeriodStart, input.purchaseDate),
          gte(supplierInvoices.billingPeriodEnd, input.purchaseDate),
          sql`${supplierInvoices.status} != 'CANCELLED'`,
        ),
        limit: 1,
      },
      purchases: {
        columns: { id: true },
        where: and(
          eq(purchases.purchaseDate, input.purchaseDate),
          eq(purchases.milkType, input.milkType),
        ),
        limit: 1,
      },
    },
  });

  if (!supplier) {
    throw new Error("Supplier not found or access denied.");
  }

  if (supplier.invoices.length > 0) {
    throw new Error(
      "Cannot undo: this purchase is part of a generated invoice.",
    );
  }

  const existingPurchase = supplier.purchases[0];
  if (!existingPurchase) return;

  await db.delete(purchases).where(eq(purchases.id, existingPurchase.id));
}
