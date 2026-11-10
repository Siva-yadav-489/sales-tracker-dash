import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries } from "@/db/schema/daily-records";
import { customerInvoices } from "@/db/schema/invoices";
import { customerSubscriptions } from "@/db/schema/subscriptions";

import { cachedQuery } from "./cache";
import { billingPeriod, indiaBusinessDate } from "./billing-utils";
import { previousBusinessDate, type CustomerFormInput, type SubscriptionFormInput } from "./customer-validation";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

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

function customerConditions(
  query: string,
  status: CustomerStatusFilter,
  timePreference?: "ALL" | "MORNING" | "EVENING",
  userId?: string,
) {
  assertUserId(userId);
  const conditions = [eq(customers.userId, userId)];

  if (query) {
    const pattern = `%${query}%`;
    const search = or(
      ilike(customers.name, pattern),
      ilike(customers.phone, pattern),
      ilike(customers.email, pattern),
    );
    if (search) conditions.push(search);
  }

  if (status !== "ALL") {
    conditions.push(eq(customers.status, status));
  }

  if (timePreference && timePreference !== "ALL") {
    conditions.push(eq(customers.timePreference, timePreference));
  }

  return and(...conditions);
}

export async function listCustomers(options: CustomerListOptions, userId: string) {
  assertUserId(userId);
  const where = customerConditions(options.query, options.status, options.timePreference, userId);
  const sortColumn = {
    name: customers.name,
    status: customers.status,
    createdAt: customers.createdAt,
  }[options.sort];
  const ordering = options.direction === "asc" ? asc(sortColumn) : desc(sortColumn);
  const offset = (options.page - 1) * options.pageSize;
  const today = indiaBusinessDate();

  const [rawRows, totalResult] = await Promise.all([
    db.select().from(customers).where(where).orderBy(ordering, asc(customers.name)).limit(options.pageSize).offset(offset),
    db.select({ value: count() }).from(customers).where(where),
  ]);

  if (!rawRows.length) {
    return { rows: [], total: totalResult[0]?.value ?? 0 };
  }

  const customerIds = rawRows.map((r) => r.id);
  const subs = await db
    .select({
      customerId: customerSubscriptions.customerId,
      defaultQuantity: customerSubscriptions.defaultQuantity,
      startDate: customerSubscriptions.startDate,
      endDate: customerSubscriptions.endDate,
    })
    .from(customerSubscriptions)
    .where(inArray(customerSubscriptions.customerId, customerIds))
    .orderBy(desc(customerSubscriptions.startDate));

  const subMap = new Map<string, string>();
  for (const s of subs) {
    const isActive = s.startDate <= today && (!s.endDate || s.endDate >= today);
    if (!subMap.has(s.customerId) || isActive) {
      subMap.set(s.customerId, s.defaultQuantity);
    }
  }

  const rows = rawRows.map((customer) => ({
    ...customer,
    defaultQuantity: subMap.get(customer.id) ?? null,
  }));

  return { rows, total: totalResult[0]?.value ?? 0 };
}

export async function getCustomerDirectorySummary(today = indiaBusinessDate(), userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `customer-directory-summary-${userId}-${today}`,
    async () => {
      const activeCondition = and(
        eq(customers.status, "ACTIVE"),
        eq(customers.userId, userId),
      );

      const currentSubscription = and(
        eq(customerSubscriptions.customerId, customers.id),
        lte(customerSubscriptions.startDate, today),
        or(isNull(customerSubscriptions.endDate), gte(customerSubscriptions.endDate, today)),
      );

      const [[active], milkRows, priceRows] = await Promise.all([
        db.select({ value: count() }).from(customers).where(activeCondition),
        db
          .select({ milkType: customers.milkType, value: count() })
          .from(customers)
          .where(activeCondition)
          .groupBy(customers.milkType),
        db
          .select({ price: customerSubscriptions.costPerLitre, value: count() })
          .from(customers)
          .innerJoin(customerSubscriptions, currentSubscription)
          .where(activeCondition)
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
    { ttlSeconds: 60, tags: ["customers", "directory", `customers-${userId}`] }
  );
}

export async function getCustomer(customerId: string, userId: string) {
  assertUserId(userId);
  const where = and(
    eq(customers.id, customerId),
    eq(customers.userId, userId),
  );

  const [customer] = await db.select().from(customers).where(where).limit(1);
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
  userId: string,
) {
  return db.transaction(async (tx) => {
    const [customer] = await tx
      .insert(customers)
      .values({
        ...customerInput,
        userId,
        email: customerInput.email || null,
        phone: customerInput.phone || null,
        address: customerInput.address || null,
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

export async function updateCustomer(
  customerId: string,
  input: CustomerFormInput,
  userId: string,
) {
  assertUserId(userId);
  const where = and(
    eq(customers.id, customerId),
    eq(customers.userId, userId),
  );

  const [customer] = await db
    .update(customers)
    .set({
      ...input,
      email: input.email || null,
      phone: input.phone || null,
      address: input.address || null,
    })
    .where(where)
    .returning({ id: customers.id });

  if (!customer) {
    throw new Error("Customer not found or access denied.");
  }
}

export type UnbilledSummary = {
  hasUnbilled: boolean;
  count: number;
  totalLitres: string;
  totalAmount: string;
  hasExistingInvoice: boolean;
  existingInvoiceId?: string;
};

export async function getCustomerUnbilledSummary(
  customerId: string,
  asOfDate: string = indiaBusinessDate(),
  userId: string,
): Promise<UnbilledSummary> {
  assertUserId(userId);
  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));

  // Verify customer belongs to userId
  const [cust] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.id, customerId), eq(customers.userId, userId)))
    .limit(1);
  if (!cust) {
    return {
      hasUnbilled: false,
      count: 0,
      totalLitres: "0",
      totalAmount: "0.00",
      hasExistingInvoice: false,
    };
  }

  // Check if an invoice already exists for this customer and current month
  const [existingInvoice] = await db
    .select({ id: customerInvoices.id })
    .from(customerInvoices)
    .where(
      and(
        eq(customerInvoices.customerId, customerId),
        eq(customerInvoices.billingPeriodStart, period.start),
        eq(customerInvoices.billingPeriodEnd, period.end),
      ),
    )
    .limit(1);

  // Deliveries this month up to asOfDate that are DELIVERED and not yet billed in any invoice
  const unbilledDeliveries = !existingInvoice
    ? await db
        .select({
          id: deliveries.id,
          quantity: deliveries.quantity,
          unitPrice: deliveries.unitPrice,
          amount: sql<string>`(${deliveries.quantity} * ${deliveries.unitPrice})::numeric`,
        })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.customerId, customerId),
            eq(deliveries.status, "DELIVERED"),
            gte(deliveries.deliveryDate, period.start),
            lte(deliveries.deliveryDate, asOfDate),
          ),
        )
    : [];

  const totalLitresNum = unbilledDeliveries.reduce((sum, d) => sum + Number(d.quantity || 0), 0);
  const totalAmountNum = unbilledDeliveries.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  return {
    hasUnbilled: unbilledDeliveries.length > 0,
    count: unbilledDeliveries.length,
    totalLitres: totalLitresNum % 1 === 0 ? String(totalLitresNum) : totalLitresNum.toFixed(2),
    totalAmount: totalAmountNum.toFixed(2),
    hasExistingInvoice: Boolean(existingInvoice),
    existingInvoiceId: existingInvoice?.id,
  };
}

export async function setCustomerStatus(
  customerId: string,
  status: "ACTIVE" | "INACTIVE",
  asOfDate: string = indiaBusinessDate(),
  userId: string,
) {
  assertUserId(userId);
  return db.transaction(async (tx) => {
    const where = and(
      eq(customers.id, customerId),
      eq(customers.userId, userId),
    );

    const [customer] = await tx
      .update(customers)
      .set({ status })
      .where(where)
      .returning({ id: customers.id });

    if (!customer) {
      throw new Error("Customer not found or access denied.");
    }

    if (status === "INACTIVE") {
      // Close any active subscriptions ending after asOfDate or with no end date
      const activeSubs = await tx
        .select()
        .from(customerSubscriptions)
        .where(
          and(
            eq(customerSubscriptions.customerId, customerId),
            or(isNull(customerSubscriptions.endDate), gte(customerSubscriptions.endDate, asOfDate)),
          ),
        );

      for (const sub of activeSubs) {
        const closedEnd = sub.startDate > asOfDate ? sub.startDate : asOfDate;
        await tx
          .update(customerSubscriptions)
          .set({ endDate: closedEnd })
          .where(eq(customerSubscriptions.id, sub.id));
      }
    }

    return customer;
  });
}

export async function addCustomerSubscription(
  customerId: string,
  input: SubscriptionFormInput,
  userId: string,
) {
  assertUserId(userId);
  await db.transaction(async (tx) => {
    const where = and(
      eq(customers.id, customerId),
      eq(customers.userId, userId),
    );

    const [customer] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(where)
      .limit(1);

    if (!customer) {
      throw new Error("Customer not found or access denied.");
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

export async function listCustomerTracker(date: string, userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `customer-tracker-${userId}-${date}`,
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
        .where(
          and(
            date <= indiaBusinessDate()
              ? or(
                  eq(customers.status, "ACTIVE"),
                  isNotNull(deliveries.id),
                )
              : eq(customers.status, "ACTIVE"),
            eq(customers.userId, userId),
          ),
        )
        .orderBy(asc(customers.name)),
    { ttlSeconds: 60, tags: ["deliveries", `customer-tracker-${userId}-${date}`] }
  );
}

export type MissedTrackerDate = {
  date: string;
  totalExpected: number;
  totalRecorded: number;
};

export async function getMissedCustomerDeliveryDates(
  userId: string,
  today: string = indiaBusinessDate(),
  lookbackDays: number = 30,
): Promise<MissedTrackerDate[]> {
  assertUserId(userId);
  return cachedQuery(
    `missed-customer-dates-${userId}-${today}`,
    async () => {
      const res = await db.execute(sql`
        WITH dates AS (
          SELECT generate_series(
            (${today}::date - (${lookbackDays} || ' days')::interval)::date,
            (${today}::date - INTERVAL '1 day')::date,
            INTERVAL '1 day'
          )::date AS check_date
        )
        SELECT 
          d.check_date::text AS date,
          COUNT(cs.id)::int AS total_expected,
          COUNT(del.id)::int AS total_recorded
        FROM dates d
        CROSS JOIN customers c
        INNER JOIN customer_subscriptions cs ON cs.customer_id = c.id
          AND cs.start_date <= d.check_date
          AND (cs.end_date IS NULL OR cs.end_date >= d.check_date)
        LEFT JOIN deliveries del ON del.customer_id = c.id
          AND del.delivery_date = d.check_date
        LEFT JOIN customer_invoices ci ON ci.customer_id = c.id
          AND ci.billing_period_start <= d.check_date
          AND ci.billing_period_end >= d.check_date
          AND ci.status != 'CANCELLED'
        WHERE c.status = 'ACTIVE'
          AND c.user_id = ${userId}
          AND ci.id IS NULL
        GROUP BY d.check_date
        HAVING COUNT(del.id) < COUNT(cs.id)
        ORDER BY d.check_date DESC;
      `);
      return res.rows.map((row: Record<string, unknown>) => ({
        date: String(row.date),
        totalExpected: Number(row.total_expected),
        totalRecorded: Number(row.total_recorded),
      }));
    },
    { ttlSeconds: 30, tags: ["deliveries", `missed-customer-dates-${userId}`] },
  );
}

export async function upsertCustomerDelivery(
  input: {
    customerId: string;
    deliveryDate: string;
    quantity?: string;
    status: "DELIVERED" | "SKIPPED";
  },
  userId: string,
) {
  assertUserId(userId);
  // Check if invoice has already been generated covering this date
  const [existingInvoice] = await db
    .select({ id: customerInvoices.id })
    .from(customerInvoices)
    .where(
      and(
        eq(customerInvoices.customerId, input.customerId),
        eq(customerInvoices.userId, userId),
        lte(customerInvoices.billingPeriodStart, input.deliveryDate),
        gte(customerInvoices.billingPeriodEnd, input.deliveryDate),
        sql`${customerInvoices.status} != 'CANCELLED'`,
      ),
    )
    .limit(1);

  if (existingInvoice) {
    throw new Error(
      "Deliveries for this date cannot be modified because an invoice has already been generated.",
    );
  }

  const where = and(
    eq(customers.id, input.customerId),
    eq(customers.userId, userId),
  );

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
    .where(where)
    .limit(1);

  if (!trackerRow) {
    throw new Error("Active subscription required for this date, or access denied.");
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

export async function deleteCustomerDelivery(
  input: {
    customerId: string;
    deliveryDate: string;
  },
  userId: string,
) {
  assertUserId(userId);
  const [cust] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.id, input.customerId), eq(customers.userId, userId)))
    .limit(1);
  if (!cust) {
    throw new Error("Customer not found or access denied.");
  }

  const [existingInvoice] = await db
    .select({ id: customerInvoices.id })
    .from(customerInvoices)
    .where(
      and(
        eq(customerInvoices.customerId, input.customerId),
        eq(customerInvoices.userId, userId),
        lte(customerInvoices.billingPeriodStart, input.deliveryDate),
        gte(customerInvoices.billingPeriodEnd, input.deliveryDate),
        sql`${customerInvoices.status} != 'CANCELLED'`,
      ),
    )
    .limit(1);

  if (existingInvoice) {
    throw new Error(
      "Cannot undo: this delivery is part of a generated invoice.",
    );
  }

  const [existingDelivery] = await db
    .select({ id: deliveries.id })
    .from(deliveries)
    .where(and(eq(deliveries.customerId, input.customerId), eq(deliveries.deliveryDate, input.deliveryDate)))
    .limit(1);

  if (!existingDelivery) return;

  await db
    .delete(deliveries)
    .where(eq(deliveries.id, existingDelivery.id));
}

export interface CustomerMonthlyDayActivity {
  date: string;
  day: number;
  dayOfWeek: number;
  status?: "DELIVERED" | "SKIPPED" | "CANCELLED";
  quantity?: string;
  unitPrice?: string;
  milkType?: string;
  amount?: string;
}

export interface CustomerMonthlyActivitySummary {
  year: number;
  month: number;
  startDate: string;
  endDate: string;
  totalActiveDays: number;
  totalDeliveredDays: number;
  totalSkippedDays: number;
  totalLitres: string;
  totalAmount: string;
  days: CustomerMonthlyDayActivity[];
}

export async function getCustomerMonthlyActivity(
  customerId: string,
  year: number,
  month: number,
  userId: string,
): Promise<CustomerMonthlyActivitySummary> {
  assertUserId(userId);
  const period = billingPeriod(year, month);

  return cachedQuery(
    `customer-monthly-activity-${customerId}-${period.start}-${period.end}`,
    async () => {
      const [cust] = await db
        .select({ id: customers.id })
        .from(customers)
        .where(and(eq(customers.id, customerId), eq(customers.userId, userId)))
        .limit(1);

      if (!cust) {
        throw new Error("Customer not found or access denied.");
      }

      const rows = await db
        .select({
          id: deliveries.id,
          deliveryDate: deliveries.deliveryDate,
          quantity: deliveries.quantity,
          unitPrice: deliveries.unitPrice,
          status: deliveries.status,
          milkType: deliveries.milkType,
        })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.customerId, customerId),
            gte(deliveries.deliveryDate, period.start),
            lte(deliveries.deliveryDate, period.end),
          ),
        )
        .orderBy(asc(deliveries.deliveryDate));

      const rowMap = new Map<string, (typeof rows)[number]>();
      for (const row of rows) {
        rowMap.set(row.deliveryDate, row);
      }

      const [y, m] = [period.year, period.month];
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const days: CustomerMonthlyDayActivity[] = [];

      let deliveredDays = 0;
      let skippedDays = 0;
      let totalLitresNum = 0;
      let totalAmountNum = 0;

      for (let day = 1; day <= lastDay; day++) {
        const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const dayOfWeek = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
        const row = rowMap.get(dateStr);

        if (row) {
          const qty = Number(row.quantity || 0);
          const price = Number(row.unitPrice || 0);
          const amt = qty * price;

          if (row.status === "DELIVERED") {
            deliveredDays += 1;
            totalLitresNum += qty;
            totalAmountNum += amt;
          } else if (row.status === "SKIPPED") {
            skippedDays += 1;
          }

          days.push({
            date: dateStr,
            day,
            dayOfWeek,
            status: row.status as "DELIVERED" | "SKIPPED" | "CANCELLED",
            quantity: row.quantity,
            unitPrice: row.unitPrice,
            milkType: row.milkType,
            amount: amt.toFixed(2),
          });
        } else {
          days.push({
            date: dateStr,
            day,
            dayOfWeek,
          });
        }
      }

      return {
        year,
        month,
        startDate: period.start,
        endDate: period.end,
        totalActiveDays: deliveredDays,
        totalDeliveredDays: deliveredDays,
        totalSkippedDays: skippedDays,
        totalLitres: totalLitresNum.toFixed(2),
        totalAmount: totalAmountNum.toFixed(2),
        days,
      };
    },
    { ttlSeconds: 60, tags: ["deliveries", `customer-monthly-${customerId}-${period.start}`] },
  );
}
