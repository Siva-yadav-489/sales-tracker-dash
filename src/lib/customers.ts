import { and, asc, count, desc, eq, gte, ilike, isNull, lte, or } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries } from "@/db/schema/daily-records";
import { customerInvoiceItems } from "@/db/schema/invoices";
import { customerSubscriptions } from "@/db/schema/subscriptions";

import { cachedQuery } from "./cache";
import { indiaBusinessDate } from "./billing-utils";
import { previousBusinessDate, type CustomerFormInput, type SubscriptionFormInput } from "./customer-validation";

export type CustomerStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
export type CustomerSort = "name" | "status" | "createdAt";

export type CustomerListOptions = {
  page: number;
  pageSize: number;
  query: string;
  status: CustomerStatusFilter;
  timePreference?: "ALL" | "MORNING" | "EVENING";
  sort: CustomerSort;
  direction: "asc" | "desc";
};

function customerConditions(query: string, status: CustomerStatusFilter, timePreference?: "ALL" | "MORNING" | "EVENING") {
  const conditions = [];

  if (query) {
    const pattern = `%${query}%`;
    conditions.push(
      or(
        ilike(customers.name, pattern),
        ilike(customers.phone, pattern),
        ilike(customers.email, pattern),
      ),
    );
  }

  if (status !== "ALL") {
    conditions.push(eq(customers.status, status));
  }

  if (timePreference && timePreference !== "ALL") {
    conditions.push(eq(customers.timePreference, timePreference));
  }

  return conditions.length ? and(...conditions) : undefined;
}

export async function listCustomers(options: CustomerListOptions) {
  const where = customerConditions(options.query, options.status, options.timePreference);
  const sortColumn = {
    name: customers.name,
    status: customers.status,
    createdAt: customers.createdAt,
  }[options.sort];
  const ordering = options.direction === "asc" ? asc(sortColumn) : desc(sortColumn);
  const offset = (options.page - 1) * options.pageSize;

  const [rows, totalResult] = await Promise.all([
    db.select().from(customers).where(where).orderBy(ordering, asc(customers.name)).limit(options.pageSize).offset(offset),
    db.select({ value: count() }).from(customers).where(where),
  ]);

  return { rows, total: totalResult[0]?.value ?? 0 };
}

export async function getCustomerDirectorySummary(today = indiaBusinessDate()) {
  return cachedQuery(
    `customer-directory-summary-${today}`,
    async () => {
      const currentSubscription = and(
        eq(customerSubscriptions.customerId, customers.id),
        lte(customerSubscriptions.startDate, today),
        or(isNull(customerSubscriptions.endDate), gte(customerSubscriptions.endDate, today)),
      );
      const [[active], milkRows, priceRows] = await Promise.all([
        db.select({ value: count() }).from(customers).where(eq(customers.status, "ACTIVE")),
        db.select({ milkType: customers.milkType, value: count() }).from(customers).where(eq(customers.status, "ACTIVE")).groupBy(customers.milkType),
        db.select({ price: customerSubscriptions.costPerLitre, value: count() })
          .from(customers)
          .innerJoin(customerSubscriptions, currentSubscription)
          .where(eq(customers.status, "ACTIVE"))
          .groupBy(customerSubscriptions.costPerLitre)
          .orderBy(asc(customerSubscriptions.costPerLitre)),
      ]);
      return {
        activeCount: active?.value ?? 0,
        cowCount: milkRows.find((row) => row.milkType === "COW")?.value ?? 0,
        buffaloCount: milkRows.find((row) => row.milkType === "BUFFALO")?.value ?? 0,
        prices: priceRows.map((row) => ({ price: row.price, count: row.value })),
      };
    },
    { ttlSeconds: 60, tags: ["customers", "directory"] }
  );
}

export async function getCustomer(customerId: string) {
  const [customer] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!customer) {
    return null;
  }

  const subscriptions = await db
    .select()
    .from(customerSubscriptions)
    .where(eq(customerSubscriptions.customerId, customerId))
    .orderBy(desc(customerSubscriptions.startDate));

  return { customer, subscriptions };
}

export async function createCustomerWithSubscription(
  customerInput: CustomerFormInput,
  subscriptionInput: SubscriptionFormInput,
) {
  return db.transaction(async (tx) => {
    const [customer] = await tx
      .insert(customers)
      .values({
        ...customerInput,
        email: customerInput.email || null,
      })
      .returning({ id: customers.id });

    if (!customer) {
      throw new Error("Customer could not be created.");
    }

    await tx.insert(customerSubscriptions).values({
      customerId: customer.id,
      ...subscriptionInput,
    });

    return customer;
  });
}

export async function updateCustomer(customerId: string, input: CustomerFormInput) {
  const [customer] = await db
    .update(customers)
    .set({ ...input, email: input.email || null })
    .where(eq(customers.id, customerId))
    .returning({ id: customers.id });

  if (!customer) {
    throw new Error("Customer not found.");
  }
}

export async function setCustomerStatus(customerId: string, status: "ACTIVE" | "INACTIVE") {
  const [customer] = await db
    .update(customers)
    .set({ status })
    .where(eq(customers.id, customerId))
    .returning({ id: customers.id });

  if (!customer) {
    throw new Error("Customer not found.");
  }
}

export async function addCustomerSubscription(customerId: string, input: SubscriptionFormInput) {
  await db.transaction(async (tx) => {
    const [customer] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.id, customerId))
      .limit(1);

    if (!customer) {
      throw new Error("Customer not found.");
    }

    const [latest] = await tx
      .select()
      .from(customerSubscriptions)
      .where(eq(customerSubscriptions.customerId, customerId))
      .orderBy(desc(customerSubscriptions.startDate))
      .limit(1);

    if (latest) {
      if (input.startDate <= latest.startDate) {
        throw new Error("A new subscription must start after the latest subscription.");
      }

      if (latest.endDate && input.startDate <= latest.endDate) {
        throw new Error("The new subscription overlaps an existing subscription.");
      }

      if (!latest.endDate) {
        await tx
          .update(customerSubscriptions)
          .set({ endDate: previousBusinessDate(input.startDate) })
          .where(eq(customerSubscriptions.id, latest.id));
      }
    }

    await tx.insert(customerSubscriptions).values({ customerId, ...input });
  });
}

export type CustomerTrackerRow = Awaited<ReturnType<typeof listCustomerTracker>>[number];

export async function listCustomerTracker(date: string) {
  return cachedQuery(
    `customer-tracker-${date}`,
    () =>
      db
        .select({
          customerId: customers.id,
          customerName: customers.name,
          subscriptionId: customerSubscriptions.id,
          defaultQuantity: customerSubscriptions.defaultQuantity,
          unitPrice: customerSubscriptions.costPerLitre,
          milkType: customers.milkType,
          timePreference: customers.timePreference,
          deliveryId: deliveries.id,
          deliveryQuantity: deliveries.quantity,
          deliveryStatus: deliveries.status,
        })
        .from(customers)
        .innerJoin(
          customerSubscriptions,
          and(
            eq(customerSubscriptions.customerId, customers.id),
            lte(customerSubscriptions.startDate, date),
            or(isNull(customerSubscriptions.endDate), gte(customerSubscriptions.endDate, date)),
          ),
        )
        .leftJoin(
          deliveries,
          and(eq(deliveries.customerId, customers.id), eq(deliveries.deliveryDate, date)),
        )
        .where(eq(customers.status, "ACTIVE"))
        .orderBy(asc(customers.name)),
    { ttlSeconds: 60, tags: ["deliveries", `customer-tracker-${date}`] }
  );
}

export async function upsertCustomerDelivery(input: {
  customerId: string;
  deliveryDate: string;
  quantity?: string;
  status: "DELIVERED" | "SKIPPED";
}) {
  const [trackerRow] = await db
    .select({
      customerId: customers.id,
      subscriptionId: customerSubscriptions.id,
      defaultQuantity: customerSubscriptions.defaultQuantity,
      unitPrice: customerSubscriptions.costPerLitre,
      milkType: customers.milkType,
    })
    .from(customers)
    .innerJoin(
      customerSubscriptions,
      and(
        eq(customerSubscriptions.customerId, customers.id),
        lte(customerSubscriptions.startDate, input.deliveryDate),
        or(
          isNull(customerSubscriptions.endDate),
          gte(customerSubscriptions.endDate, input.deliveryDate),
        ),
      ),
    )
    .where(and(eq(customers.id, input.customerId), eq(customers.status, "ACTIVE")))
    .limit(1);

  if (!trackerRow) {
    throw new Error("An active subscription is required for this customer and date.");
  }

  const quantity = input.status === "DELIVERED" ? input.quantity ?? trackerRow.defaultQuantity : "0";

  await db
    .insert(deliveries)
    .values({
      customerId: trackerRow.customerId,
      subscriptionId: trackerRow.subscriptionId,
      deliveryDate: input.deliveryDate,
      quantity,
      unitPrice: trackerRow.unitPrice,
      milkType: trackerRow.milkType,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: [deliveries.customerId, deliveries.deliveryDate],
      set: {
        subscriptionId: trackerRow.subscriptionId,
        quantity,
        unitPrice: trackerRow.unitPrice,
        milkType: trackerRow.milkType,
        status: input.status,
      },
    });
}

export async function deleteCustomerDelivery(input: {
  customerId: string;
  deliveryDate: string;
}) {
  const [existingDelivery] = await db
    .select({ id: deliveries.id })
    .from(deliveries)
    .where(and(eq(deliveries.customerId, input.customerId), eq(deliveries.deliveryDate, input.deliveryDate)))
    .limit(1);

  if (!existingDelivery) return;

  const [invoiceItem] = await db
    .select({ id: customerInvoiceItems.id })
    .from(customerInvoiceItems)
    .where(eq(customerInvoiceItems.deliveryId, existingDelivery.id))
    .limit(1);

  if (invoiceItem) {
    throw new Error("Cannot undo: this delivery is part of a generated invoice.");
  }

  await db
    .delete(deliveries)
    .where(eq(deliveries.id, existingDelivery.id));
}
