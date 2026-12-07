import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  customerInvoices,
  customers,
  customerSubscriptions,
  deliveries,
} from "@/db/schema";
import { billingPeriod, indiaBusinessDate } from "@/lib/billing-utils";
import { cachedQuery } from "@/lib/cache";
import { clampPage, DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { previousBusinessDate } from "@/lib/customer-validation";
import type {
  CustomerFormInput,
  SubscriptionFormInput,
  CustomerListOptions,
  CustomerStatusFilter,
  CustomerTrackerPageOptions,
  MissedTrackerDate,
  UnbilledSummary,
} from "./customers.types";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

export async function createCustomerWithSubscriptionInDb(
  customerInput: CustomerFormInput,
  subscriptionInput: SubscriptionFormInput,
  userId: string,
) {
  assertUserId(userId);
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

export async function updateCustomerInDb(
  customerId: string,
  input: CustomerFormInput,
  userId: string,
) {
  assertUserId(userId);
  const [customer] = await db
    .update(customers)
    .set({
      ...input,
      email: input.email || null,
      phone: input.phone || null,
      address: input.address || null,
    })
    .where(and(eq(customers.id, customerId), eq(customers.userId, userId)))
    .returning({ id: customers.id });

  if (!customer) {
    throw new Error("Customer not found or access denied.");
  }

  return customer;
}

export async function addCustomerSubscriptionInDb(
  customerId: string,
  input: SubscriptionFormInput,
  userId: string,
) {
  assertUserId(userId);
  await db.transaction(async (tx) => {
    const customer = await tx.query.customers.findFirst({
      columns: { id: true },
      where: and(eq(customers.id, customerId), eq(customers.userId, userId)),
      with: {
        subscriptions: {
          orderBy: [desc(customerSubscriptions.startDate)],
          limit: 1,
        },
      },
    });

    if (!customer) {
      throw new Error("Customer not found or access denied.");
    }

    const latest = customer.subscriptions[0];
    if (latest) {
      if (input.startDate <= latest.startDate) {
        throw new Error(
          "A new subscription must start after the latest subscription.",
        );
      }

      if (latest.endDate && input.startDate <= latest.endDate) {
        throw new Error(
          "The new subscription overlaps an existing subscription.",
        );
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

async function generateCustomerSettlementInvoiceInDb(
  customerId: string,
  asOfDate: string,
  userId: string,
): Promise<{ invoiceId: string; created: boolean }> {
  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));
  const serviceEnd = asOfDate < period.end ? asOfDate : period.end;

  const customer = await db.query.customers.findFirst({
    columns: { userId: true },
    where: and(eq(customers.id, customerId), eq(customers.userId, userId)),
    with: {
      invoices: {
        columns: { id: true },
        where: and(
          eq(customerInvoices.billingPeriodStart, period.start),
          eq(customerInvoices.billingPeriodEnd, period.end),
          eq(customerInvoices.userId, userId),
        ),
        limit: 1,
      },
    },
  });

  if (!customer) throw new Error("Customer not found.");

  const existing = customer.invoices[0];
  if (existing) {
    return { invoiceId: existing.id, created: false };
  }

  const [totals] = await db
    .select({
      amount: sql<string>`coalesce(sum(case when ${deliveries.status} = 'DELIVERED' then (${deliveries.quantity} * ${deliveries.unitPrice}) else 0 end), 0)::numeric`,
      billableDays: sql<number>`coalesce(count(case when ${deliveries.status} = 'DELIVERED' and ${deliveries.quantity} > 0 then 1 end), 0)::int`,
    })
    .from(deliveries)
    .where(
      and(
        eq(deliveries.customerId, customerId),
        gte(deliveries.deliveryDate, period.start),
        lte(deliveries.deliveryDate, serviceEnd),
      ),
    );

  const [invoice] = await db
    .insert(customerInvoices)
    .values({
      customerId,
      userId: customer.userId,
      billingPeriodStart: period.start,
      billingPeriodEnd: period.end,
      billableDays: totals?.billableDays ?? 0,
      amount: totals?.amount ?? "0",
      status: "ISSUED",
    })
    .onConflictDoNothing({
      target: [
        customerInvoices.customerId,
        customerInvoices.billingPeriodStart,
        customerInvoices.billingPeriodEnd,
      ],
    })
    .returning({ id: customerInvoices.id });

  if (!invoice) {
    const existingAfterConflict = await db.query.customerInvoices.findFirst({
      columns: { id: true },
      where: and(
        eq(customerInvoices.customerId, customerId),
        eq(customerInvoices.billingPeriodStart, period.start),
        eq(customerInvoices.billingPeriodEnd, period.end),
        eq(customerInvoices.userId, userId),
      ),
    });
    return { invoiceId: existingAfterConflict!.id, created: false };
  }

  return { invoiceId: invoice.id, created: true };
}

export async function setCustomerStatusInDb(
  customerId: string,
  nextStatus: "ACTIVE" | "INACTIVE",
  effectiveDate: string = indiaBusinessDate(),
  userId: string,
  generateInvoice?: boolean,
) {
  assertUserId(userId);
  await db.transaction(async (tx) => {
    const [customer] = await tx
      .update(customers)
      .set({ status: nextStatus })
      .where(and(eq(customers.id, customerId), eq(customers.userId, userId)))
      .returning({ id: customers.id });

    if (!customer) {
      throw new Error("Customer not found or access denied.");
    }

    if (nextStatus === "INACTIVE") {
      const activeSubs = await tx
        .select()
        .from(customerSubscriptions)
        .where(
          and(
            eq(customerSubscriptions.customerId, customerId),
            or(
              isNull(customerSubscriptions.endDate),
              gte(customerSubscriptions.endDate, effectiveDate),
            ),
          ),
        );

      for (const sub of activeSubs) {
        const closedEnd =
          sub.startDate > effectiveDate ? sub.startDate : effectiveDate;
        await tx
          .update(customerSubscriptions)
          .set({ endDate: closedEnd })
          .where(eq(customerSubscriptions.id, sub.id));
      }
    }
  });

  let invoiceId: string | undefined;
  if (nextStatus === "INACTIVE" && generateInvoice) {
    const result = await generateCustomerSettlementInvoiceInDb(
      customerId,
      effectiveDate,
      userId,
    );
    invoiceId = result.invoiceId;
  }

  return { invoiceId };
}

export async function getCustomerMonthlyActivityInDb(
  customerId: string,
  year: number,
  month: number,
  userId: string,
) {
  assertUserId(userId);
  const period = billingPeriod(year, month);

  return cachedQuery(
    `customer-monthly-activity-${customerId}-${period.start}-${period.end}`,
    async () => {
      const customer = await db.query.customers.findFirst({
        columns: { id: true },
        where: and(eq(customers.id, customerId), eq(customers.userId, userId)),
        with: {
          deliveries: {
            columns: {
              id: true,
              deliveryDate: true,
              quantity: true,
              unitPrice: true,
              status: true,
              milkType: true,
            },
            where: and(
              gte(deliveries.deliveryDate, period.start),
              lte(deliveries.deliveryDate, period.end),
            ),
            orderBy: [asc(deliveries.deliveryDate)],
          },
        },
      });

      if (!customer) {
        throw new Error("Customer not found or access denied.");
      }

      const rowMap = new Map<string, (typeof customer.deliveries)[number]>();
      for (const row of customer.deliveries) {
        rowMap.set(row.deliveryDate, row);
      }

      const [y, m] = [period.year, period.month];
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const days: Array<{
        date: string;
        day: number;
        dayOfWeek: number;
        status?: "DELIVERED" | "SKIPPED" | "CANCELLED";
        quantity?: string;
        unitPrice?: string;
        milkType?: string;
        amount?: string;
      }> = [];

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
    {
      ttlSeconds: 60,
      tags: ["deliveries", `customer-monthly-${customerId}-${period.start}`],
    },
  );
}

export const getCustomerMonthlyActivity = getCustomerMonthlyActivityInDb;

function customerConditions(
  query: string,
  status: CustomerStatusFilter,
  timePreference?: "ALL" | "MORNING" | "EVENING",
  milkType?: "ALL" | "COW" | "BUFFALO",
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
      ilike(customers.address, pattern),
    );
    if (search) conditions.push(search);
  }

  if (status !== "ALL") {
    conditions.push(eq(customers.status, status));
  }

  if (timePreference && timePreference !== "ALL") {
    conditions.push(eq(customers.timePreference, timePreference));
  }

  if (milkType && milkType !== "ALL") {
    conditions.push(eq(customers.milkType, milkType));
  }

  return and(...conditions);
}

export async function listCustomers(options: CustomerListOptions, userId: string) {
  assertUserId(userId);
  const pageSize = options.pageSize > 0 ? options.pageSize : DEFAULT_PAGE_SIZE;
  const where = customerConditions(
    options.query,
    options.status,
    options.timePreference,
    options.milkType,
    userId,
  );
  const sortColumn = {
    name: customers.name,
    timePreference: customers.timePreference,
    status: customers.status,
    createdAt: customers.createdAt,
  }[options.sort];
  const ordering = options.direction === "asc" ? asc(sortColumn) : desc(sortColumn);
  const requestedPage = options.page > 0 ? options.page : 1;
  const offset = (requestedPage - 1) * pageSize;
  const today = indiaBusinessDate();

  const [initialRows, totalResult] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(where)
      .orderBy(ordering, asc(customers.name), asc(customers.id))
      .limit(pageSize)
      .offset(offset),
    db.select({ value: count() }).from(customers).where(where),
  ]);

  const total = totalResult[0]?.value ?? 0;
  const effectivePage = clampPage(requestedPage, total, pageSize);
  const rawRows =
    initialRows.length === 0 && total > 0 && effectivePage !== requestedPage
      ? await db
          .select()
          .from(customers)
          .where(where)
          .orderBy(ordering, asc(customers.name), asc(customers.id))
          .limit(pageSize)
          .offset((effectivePage - 1) * pageSize)
      : initialRows;

  if (!rawRows.length) {
    return { rows: [], total, page: effectivePage };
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

  return { rows, total, page: effectivePage };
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

function customerTrackerBaseWhere(
  date: string,
  userId: string,
  shift: "ALL" | "MORNING" | "EVENING" = "ALL",
) {
  const today = indiaBusinessDate();
  const conditions = [
    date <= today
      ? or(eq(customers.status, "ACTIVE"), isNotNull(deliveries.id))
      : eq(customers.status, "ACTIVE"),
    eq(customers.userId, userId),
  ];

  if (shift !== "ALL") {
    conditions.push(eq(customers.timePreference, shift));
  }

  return conditions;
}

export async function getCustomerTrackerCounts(
  date: string,
  shift: "ALL" | "MORNING" | "EVENING",
  userId: string,
) {
  assertUserId(userId);
  return cachedQuery(
    `customer-tracker-counts-${userId}-${date}-${shift}`,
    async () => {
      const [row] = await db
        .select({
          total: count(),
          deliveredCount: sql<number>`count(*) filter (where ${deliveries.status} = 'DELIVERED')::int`,
          skippedCount: sql<number>`count(*) filter (where ${deliveries.status} = 'SKIPPED')::int`,
        })
        .from(customers)
        .innerJoin(
          customerSubscriptions,
          and(
            eq(customerSubscriptions.customerId, customers.id),
            lte(customerSubscriptions.startDate, date),
            or(
              isNull(customerSubscriptions.endDate),
              gte(customerSubscriptions.endDate, date),
            ),
          ),
        )
        .leftJoin(
          deliveries,
          and(
            eq(deliveries.customerId, customers.id),
            eq(deliveries.deliveryDate, date),
          ),
        )
        .where(and(...customerTrackerBaseWhere(date, userId, shift)));

      const total = row?.total ?? 0;
      const deliveredCount = Number(row?.deliveredCount ?? 0);
      const skippedCount = Number(row?.skippedCount ?? 0);
      return {
        total,
        deliveredCount,
        skippedCount,
        markedCount: deliveredCount + skippedCount,
      };
    },
    { ttlSeconds: 60, tags: ["deliveries", `customer-tracker-${userId}-${date}`] },
  );
}

export async function listCustomerTrackerPage(
  options: CustomerTrackerPageOptions,
  userId: string,
) {
  assertUserId(userId);
  const pageSize = options.pageSize > 0 ? options.pageSize : DEFAULT_PAGE_SIZE;
  const shift = options.shift ?? "ALL";
  const status = options.status ?? "ALL";
  const milkType = options.milkType ?? "ALL";
  const query = options.query?.trim() ?? "";
  const sort = options.sort ?? "name";
  const direction = options.direction ?? "asc";
  const requestedPage = options.page > 0 ? options.page : 1;

  const cacheKey = `customer-tracker-page-${userId}-${options.date}-${requestedPage}-${pageSize}-${shift}-${status}-${milkType}-${sort}-${direction}-${query}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const conditions = customerTrackerBaseWhere(options.date, userId, shift);

      if (query) {
        const pattern = `%${query}%`;
        const search = or(
          ilike(customers.name, pattern),
          ilike(customers.phone, pattern),
        );
        if (search) conditions.push(search);
      }

      const rawMilkTypes = String(milkType)
        .split(",")
        .map((m) => m.trim().toUpperCase())
        .filter((m): m is "COW" | "BUFFALO" => m === "COW" || m === "BUFFALO");

      if (rawMilkTypes.length === 1) {
        conditions.push(eq(customers.milkType, rawMilkTypes[0]));
      } else if (rawMilkTypes.length > 1) {
        conditions.push(inArray(customers.milkType, rawMilkTypes));
      }

      const rawStatuses = String(status)
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(
          (s): s is "UNMARKED" | "MARKED" | "DELIVERED" | "SKIPPED" =>
            s === "UNMARKED" || s === "MARKED" || s === "DELIVERED" || s === "SKIPPED",
        );

      if (rawStatuses.length === 1) {
        const s = rawStatuses[0];
        if (s === "UNMARKED") {
          conditions.push(isNull(deliveries.id));
        } else if (s === "MARKED") {
          conditions.push(isNotNull(deliveries.id));
        } else if (s === "DELIVERED" || s === "SKIPPED") {
          conditions.push(eq(deliveries.status, s));
        }
      } else if (rawStatuses.length > 1) {
        const statusOrs: SQL[] = [];
        for (const s of rawStatuses) {
          if (s === "UNMARKED") {
            statusOrs.push(isNull(deliveries.id));
          } else if (s === "MARKED") {
            statusOrs.push(isNotNull(deliveries.id));
          } else if (s === "DELIVERED" || s === "SKIPPED") {
            statusOrs.push(eq(deliveries.status, s));
          }
        }
        if (statusOrs.length > 0) {
          conditions.push(or(...statusOrs)!);
        }
      }

      const where = and(...conditions);

      const sortExpr = {
        name: customers.name,
        timePreference: customers.timePreference,
        quantity: sql`COALESCE(${deliveries.quantity}, ${customerSubscriptions.defaultQuantity})::numeric`,
        status: sql`CASE WHEN ${deliveries.status} = 'DELIVERED' THEN 1 WHEN ${deliveries.status} = 'SKIPPED' THEN 2 WHEN ${deliveries.status} = 'CANCELLED' THEN 3 ELSE 0 END`,
      }[sort];

      const primaryOrder = direction === "asc" ? asc(sortExpr) : desc(sortExpr);

      const baseQuery = (limitVal: number, offsetVal: number) =>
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
              lte(customerSubscriptions.startDate, options.date),
              or(
                isNull(customerSubscriptions.endDate),
                gte(customerSubscriptions.endDate, options.date),
              ),
            ),
          )
          .leftJoin(
            deliveries,
            and(
              eq(deliveries.customerId, customers.id),
              eq(deliveries.deliveryDate, options.date),
            ),
          )
          .where(where)
          .orderBy(primaryOrder, asc(customers.name), asc(customers.id))
          .limit(limitVal)
          .offset(offsetVal);

      const [initialRows, totalResult] = await Promise.all([
        baseQuery(pageSize, (requestedPage - 1) * pageSize),
        db
          .select({ value: count() })
          .from(customers)
          .innerJoin(
            customerSubscriptions,
            and(
              eq(customerSubscriptions.customerId, customers.id),
              lte(customerSubscriptions.startDate, options.date),
              or(
                isNull(customerSubscriptions.endDate),
                gte(customerSubscriptions.endDate, options.date),
              ),
            ),
          )
          .leftJoin(
            deliveries,
            and(
              eq(deliveries.customerId, customers.id),
              eq(deliveries.deliveryDate, options.date),
            ),
          )
          .where(where),
      ]);

      const total = totalResult[0]?.value ?? 0;
      const effectivePage = clampPage(requestedPage, total, pageSize);
      const rows =
        initialRows.length === 0 && total > 0 && effectivePage !== requestedPage
          ? await baseQuery(pageSize, (effectivePage - 1) * pageSize)
          : initialRows;

      return { rows, total, page: effectivePage };
    },
    { ttlSeconds: 60, tags: ["deliveries", `customer-tracker-${userId}-${options.date}`] },
  );
}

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
