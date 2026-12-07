import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  purchases,
  supplierInvoices,
  suppliers,
  supplierSubscriptions,
} from "@/db/schema";
import { billingPeriod, indiaBusinessDate } from "@/lib/billing-utils";
import { cachedQuery } from "@/lib/cache";
import { clampPage, DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { previousBusinessDate } from "@/lib/customer-validation";
import type {
  SupplierFormInput,
  SupplierSubscriptionFormInput,
  MissedTrackerDate,
  SupplierListOptions,
  SupplierStatusFilter,
  SupplierTrackerPageOptions,
  UnbilledSummary,
} from "./suppliers.types";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

export async function createSupplierWithSubscriptionInDb(
  party: SupplierFormInput,
  subscription: SupplierSubscriptionFormInput,
  userId: string,
) {
  assertUserId(userId);
  return db.transaction(async (tx) => {
    const [supplier] = await tx
      .insert(suppliers)
      .values({
        ...party,
        userId,
        email: party.email || null,
        phone: party.phone || null,
        address: party.address || null,
      })
      .returning({ id: suppliers.id });

    if (!supplier) {
      throw new Error("Supplier could not be created.");
    }

    await tx.insert(supplierSubscriptions).values({
      supplierId: supplier.id,
      ...subscription,
    });

    return supplier;
  });
}

export async function updateSupplierInDb(
  supplierId: string,
  input: SupplierFormInput,
  userId: string,
) {
  assertUserId(userId);
  const [supplier] = await db
    .update(suppliers)
    .set({
      ...input,
      email: input.email || null,
      phone: input.phone || null,
      address: input.address || null,
    })
    .where(and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)))
    .returning({ id: suppliers.id });

  if (!supplier) {
    throw new Error("Supplier not found or access denied.");
  }

  return supplier;
}

export async function addSupplierSubscriptionInDb(
  supplierId: string,
  input: SupplierSubscriptionFormInput,
  userId: string,
) {
  assertUserId(userId);
  await db.transaction(async (tx) => {
    const supplier = await tx.query.suppliers.findFirst({
      columns: { id: true },
      where: and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)),
      with: {
        subscriptions: {
          where: eq(supplierSubscriptions.milkType, input.milkType),
          orderBy: [desc(supplierSubscriptions.startDate)],
          limit: 1,
        },
      },
    });

    if (!supplier) {
      throw new Error("Supplier not found or access denied.");
    }

    const latest = supplier.subscriptions[0];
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
          .update(supplierSubscriptions)
          .set({ endDate: previousBusinessDate(input.startDate) })
          .where(eq(supplierSubscriptions.id, latest.id));
      }
    }

    await tx.insert(supplierSubscriptions).values({ supplierId, ...input });
  });
}

async function generateSupplierSettlementInvoiceInDb(
  supplierId: string,
  asOfDate: string,
  userId: string,
): Promise<{ invoiceId: string; created: boolean }> {
  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));
  const serviceEnd = asOfDate < period.end ? asOfDate : period.end;

  const supplier = await db.query.suppliers.findFirst({
    columns: { userId: true },
    where: and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)),
    with: {
      invoices: {
        columns: { id: true },
        where: and(
          eq(supplierInvoices.billingPeriodStart, period.start),
          eq(supplierInvoices.billingPeriodEnd, period.end),
          eq(supplierInvoices.userId, userId),
        ),
        limit: 1,
      },
    },
  });

  if (!supplier) throw new Error("Supplier not found.");

  const existing = supplier.invoices[0];
  if (existing) {
    return { invoiceId: existing.id, created: false };
  }

  const [totals] = await db
    .select({
      amount: sql<string>`coalesce(sum(case when ${purchases.status} = 'PURCHASED' then (${purchases.quantity} * ${purchases.unitPrice}) else 0 end), 0)::numeric`,
      billableDays: sql<number>`coalesce(count(case when ${purchases.status} = 'PURCHASED' and ${purchases.quantity} > 0 then 1 end), 0)::int`,
      cowAmount: sql<string>`coalesce(sum(case when ${purchases.status} = 'PURCHASED' and ${purchases.milkType} = 'COW' then (${purchases.quantity} * ${purchases.unitPrice}) else 0 end), 0)::numeric`,
      buffaloAmount: sql<string>`coalesce(sum(case when ${purchases.status} = 'PURCHASED' and ${purchases.milkType} = 'BUFFALO' then (${purchases.quantity} * ${purchases.unitPrice}) else 0 end), 0)::numeric`,
    })
    .from(purchases)
    .where(
      and(
        eq(purchases.supplierId, supplierId),
        gte(purchases.purchaseDate, period.start),
        lte(purchases.purchaseDate, serviceEnd),
      ),
    );

  const [invoice] = await db
    .insert(supplierInvoices)
    .values({
      supplierId,
      userId: supplier.userId,
      billingPeriodStart: period.start,
      billingPeriodEnd: period.end,
      billableDays: totals?.billableDays ?? 0,
      amount: totals?.amount ?? "0",
      cowAmount: totals?.cowAmount ?? "0",
      buffaloAmount: totals?.buffaloAmount ?? "0",
      status: "ISSUED",
    })
    .onConflictDoNothing({
      target: [
        supplierInvoices.supplierId,
        supplierInvoices.billingPeriodStart,
        supplierInvoices.billingPeriodEnd,
      ],
    })
    .returning({ id: supplierInvoices.id });

  if (!invoice) {
    const existingAfterConflict = await db.query.supplierInvoices.findFirst({
      columns: { id: true },
      where: and(
        eq(supplierInvoices.supplierId, supplierId),
        eq(supplierInvoices.billingPeriodStart, period.start),
        eq(supplierInvoices.billingPeriodEnd, period.end),
        eq(supplierInvoices.userId, userId),
      ),
    });
    return { invoiceId: existingAfterConflict!.id, created: false };
  }

  return { invoiceId: invoice.id, created: true };
}

export async function setSupplierStatusInDb(
  supplierId: string,
  status: "ACTIVE" | "INACTIVE",
  effectiveDate: string = indiaBusinessDate(),
  userId: string,
  generateInvoice?: boolean,
) {
  assertUserId(userId);
  await db.transaction(async (tx) => {
    const [supplier] = await tx
      .update(suppliers)
      .set({ status })
      .where(and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)))
      .returning({ id: suppliers.id });

    if (!supplier) {
      throw new Error("Supplier not found or access denied.");
    }

    if (status === "INACTIVE") {
      const activeSubs = await tx
        .select()
        .from(supplierSubscriptions)
        .where(
          and(
            eq(supplierSubscriptions.supplierId, supplierId),
            or(
              isNull(supplierSubscriptions.endDate),
              gte(supplierSubscriptions.endDate, effectiveDate),
            ),
          ),
        );

      for (const sub of activeSubs) {
        const closedEnd =
          sub.startDate > effectiveDate ? sub.startDate : effectiveDate;
        await tx
          .update(supplierSubscriptions)
          .set({ endDate: closedEnd })
          .where(eq(supplierSubscriptions.id, sub.id));
      }
    }
  });

  let invoiceId: string | undefined;
  if (status === "INACTIVE" && generateInvoice) {
    const result = await generateSupplierSettlementInvoiceInDb(
      supplierId,
      effectiveDate,
      userId,
    );
    invoiceId = result.invoiceId;
  }

  return { invoiceId };
}

export async function getSupplierMonthlyActivityInDb(
  supplierId: string,
  year: number,
  month: number,
  userId: string,
) {
  assertUserId(userId);
  const period = billingPeriod(year, month);

  return cachedQuery(
    `supplier-monthly-activity-${supplierId}-${period.start}-${period.end}`,
    async () => {
      const supplier = await db.query.suppliers.findFirst({
        columns: { id: true },
        where: and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)),
        with: {
          purchases: {
            columns: {
              id: true,
              purchaseDate: true,
              quantity: true,
              unitPrice: true,
              status: true,
              milkType: true,
            },
            where: and(
              gte(purchases.purchaseDate, period.start),
              lte(purchases.purchaseDate, period.end),
            ),
            orderBy: [asc(purchases.purchaseDate)],
          },
        },
      });

      if (!supplier) {
        throw new Error("Supplier not found or access denied.");
      }

      const rowMap = new Map<string, typeof supplier.purchases>();
      for (const row of supplier.purchases) {
        const existing = rowMap.get(row.purchaseDate) || [];
        existing.push(row);
        rowMap.set(row.purchaseDate, existing);
      }

      const [y, m] = [period.year, period.month];
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const days: Array<{
        date: string;
        day: number;
        dayOfWeek: number;
        status?: "PURCHASED" | "SKIPPED" | "CANCELLED";
        quantity?: string;
        amount?: string;
        details?: Array<{
          id: string;
          purchaseDate: string;
          milkType: string;
          quantity: string;
          unitPrice: string;
          status: "PURCHASED" | "SKIPPED" | "CANCELLED";
          amount: string;
        }>;
      }> = [];

      let purchasedDays = 0;
      let skippedDays = 0;
      let totalLitresNum = 0;
      let totalAmountNum = 0;

      for (let day = 1; day <= lastDay; day++) {
        const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const dayOfWeek = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
        const dayRows = rowMap.get(dateStr);

        if (dayRows && dayRows.length > 0) {
          const hasPurchased = dayRows.some((r) => r.status === "PURCHASED");
          const allSkipped = dayRows.every((r) => r.status === "SKIPPED");
          const status = hasPurchased
            ? ("PURCHASED" as const)
            : allSkipped
              ? ("SKIPPED" as const)
              : ("CANCELLED" as const);

          let dayLitres = 0;
          let dayAmount = 0;
          const details: Array<{
            id: string;
            purchaseDate: string;
            milkType: string;
            quantity: string;
            unitPrice: string;
            status: "PURCHASED" | "SKIPPED" | "CANCELLED";
            amount: string;
          }> = [];

          for (const r of dayRows) {
            const qty = Number(r.quantity || 0);
            const price = Number(r.unitPrice || 0);
            const amt = qty * price;

            if (r.status === "PURCHASED") {
              dayLitres += qty;
              dayAmount += amt;
            }

            details.push({
              id: r.id,
              purchaseDate: r.purchaseDate,
              milkType: r.milkType,
              quantity: r.quantity,
              unitPrice: r.unitPrice,
              status: r.status as "PURCHASED" | "SKIPPED" | "CANCELLED",
              amount: amt.toFixed(2),
            });
          }

          if (hasPurchased) {
            purchasedDays += 1;
            totalLitresNum += dayLitres;
            totalAmountNum += dayAmount;
          } else if (allSkipped) {
            skippedDays += 1;
          }

          days.push({
            date: dateStr,
            day,
            dayOfWeek,
            status,
            quantity: dayLitres.toFixed(2),
            amount: dayAmount.toFixed(2),
            details,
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
        totalActiveDays: purchasedDays,
        totalPurchasedDays: purchasedDays,
        totalSkippedDays: skippedDays,
        totalLitres: totalLitresNum.toFixed(2),
        totalAmount: totalAmountNum.toFixed(2),
        days,
      };
    },
    {
      ttlSeconds: 60,
      tags: ["purchases", `supplier-monthly-${supplierId}-${period.start}`],
    },
  );
}

export const getSupplierMonthlyActivity = getSupplierMonthlyActivityInDb;

function supplierConditions(
  query: string,
  status: SupplierStatusFilter,
  timePreference: "ALL" | "MORNING" | "EVENING" | undefined,
  milkType: "ALL" | "COW" | "BUFFALO" | undefined,
  today: string,
  userId?: string,
) {
  assertUserId(userId);
  const conditions = [eq(suppliers.userId, userId)];
  if (query) {
    const pattern = `%${query}%`;
    const search = or(
      ilike(suppliers.name, pattern),
      ilike(suppliers.phone, pattern),
      ilike(suppliers.email, pattern),
      ilike(suppliers.address, pattern),
    );
    if (search) conditions.push(search);
  }
  if (status !== "ALL") conditions.push(eq(suppliers.status, status));
  if (timePreference && timePreference !== "ALL") conditions.push(eq(suppliers.timePreference, timePreference));
  if (milkType && milkType !== "ALL") {
    if (status === "ACTIVE") {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM supplier_subscriptions ss WHERE ss.supplier_id = ${suppliers.id} AND ss.milk_type = ${milkType} AND ss.start_date <= ${today} AND (ss.end_date IS NULL OR ss.end_date >= ${today}))`,
      );
    } else {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM supplier_subscriptions ss WHERE ss.supplier_id = ${suppliers.id} AND ss.milk_type = ${milkType})`,
      );
    }
  }
  return and(...conditions);
}

export async function listSuppliers(options: SupplierListOptions, userId: string) {
  assertUserId(userId);
  const pageSize = options.pageSize > 0 ? options.pageSize : DEFAULT_PAGE_SIZE;
  const today = indiaBusinessDate();
  const where = supplierConditions(
    options.query,
    options.status,
    options.timePreference,
    options.milkType,
    today,
    userId,
  );
  const sortColumn = {
    name: suppliers.name,
    timePreference: suppliers.timePreference,
    status: suppliers.status,
    createdAt: suppliers.createdAt,
  }[options.sort];
  const ordering = options.direction === "asc" ? asc(sortColumn) : desc(sortColumn);
  const requestedPage = options.page > 0 ? options.page : 1;
  const offset = (requestedPage - 1) * pageSize;

  const [initialRows, totalResult] = await Promise.all([
    db
      .select()
      .from(suppliers)
      .where(where)
      .orderBy(ordering, asc(suppliers.name), asc(suppliers.id))
      .limit(pageSize)
      .offset(offset),
    db.select({ value: count() }).from(suppliers).where(where),
  ]);

  const total = totalResult[0]?.value ?? 0;
  const effectivePage = clampPage(requestedPage, total, pageSize);
  const rawRows =
    initialRows.length === 0 && total > 0 && effectivePage !== requestedPage
      ? await db
          .select()
          .from(suppliers)
          .where(where)
          .orderBy(ordering, asc(suppliers.name), asc(suppliers.id))
          .limit(pageSize)
          .offset((effectivePage - 1) * pageSize)
      : initialRows;

  if (!rawRows.length) {
    return { rows: [], total, page: effectivePage };
  }

  const supplierIds = rawRows.map((r) => r.id);
  const subs = await db
    .select({
      supplierId: supplierSubscriptions.supplierId,
      milkType: supplierSubscriptions.milkType,
      defaultQuantity: supplierSubscriptions.defaultQuantity,
      startDate: supplierSubscriptions.startDate,
      endDate: supplierSubscriptions.endDate,
    })
    .from(supplierSubscriptions)
    .where(inArray(supplierSubscriptions.supplierId, supplierIds))
    .orderBy(desc(supplierSubscriptions.startDate));

  const subMap = new Map<string, Map<"COW" | "BUFFALO", string>>();
  for (const s of subs) {
    let supplierSub = subMap.get(s.supplierId);
    if (!supplierSub) {
      supplierSub = new Map();
      subMap.set(s.supplierId, supplierSub);
    }
    const isActive = s.startDate <= today && (!s.endDate || s.endDate >= today);
    if (!supplierSub.has(s.milkType) || isActive) {
      supplierSub.set(s.milkType, s.defaultQuantity);
    }
  }

  const rows = rawRows.map((supplier) => {
    const milkMap = subMap.get(supplier.id);
    const subList: { milkType: "COW" | "BUFFALO"; defaultQuantity: string }[] = [];
    if (milkMap) {
      for (const [milkType, defaultQuantity] of milkMap.entries()) {
        subList.push({ milkType, defaultQuantity });
      }
    }
    return {
      ...supplier,
      subscriptions: subList,
    };
  });

  return { rows, total, page: effectivePage };
}

export async function getSupplierDirectorySummary(today = indiaBusinessDate(), userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `supplier-directory-summary-${userId}-${today}`,
    async () => {
      const currentSubscription = and(
        eq(supplierSubscriptions.supplierId, suppliers.id),
        lte(supplierSubscriptions.startDate, today),
        or(isNull(supplierSubscriptions.endDate), gte(supplierSubscriptions.endDate, today)),
      );
      const supplierFilter = and(
        eq(suppliers.status, "ACTIVE"),
        eq(suppliers.userId, userId),
      );
      const [[active], milkRows, priceRows] = await Promise.all([
        db.select({ value: count() }).from(suppliers).where(supplierFilter),
        db.select({ milkType: supplierSubscriptions.milkType, value: count() })
          .from(suppliers)
          .innerJoin(supplierSubscriptions, currentSubscription)
          .where(supplierFilter)
          .groupBy(supplierSubscriptions.milkType),
        db.select({ price: supplierSubscriptions.costPerLitre, value: count() })
          .from(suppliers)
          .innerJoin(supplierSubscriptions, currentSubscription)
          .where(supplierFilter)
          .groupBy(supplierSubscriptions.costPerLitre)
          .orderBy(asc(supplierSubscriptions.costPerLitre)),
      ]);
      return {
        activeCount: active?.value ?? 0,
        cowCount: milkRows.find((row) => row.milkType === "COW")?.value ?? 0,
        buffaloCount: milkRows.find((row) => row.milkType === "BUFFALO")?.value ?? 0,
        prices: priceRows.map((row) => ({ price: row.price, count: row.value })),
      };
    },
    { ttlSeconds: 60, tags: ["suppliers", "directory", `suppliers-${userId}`] }
  );
}

export async function getSupplier(supplierId: string, userId: string) {
  assertUserId(userId);
  const where = and(
    eq(suppliers.id, supplierId),
    eq(suppliers.userId, userId),
  );
  const [supplier] = await db.select().from(suppliers).where(where).limit(1);
  if (!supplier) return null;
  const subscriptions = await db.select().from(supplierSubscriptions).where(eq(supplierSubscriptions.supplierId, supplierId)).orderBy(desc(supplierSubscriptions.startDate));
  return { supplier, subscriptions };
}

export async function getSupplierUnbilledSummary(
  supplierId: string,
  asOfDate: string = indiaBusinessDate(),
  userId: string,
): Promise<UnbilledSummary> {
  assertUserId(userId);
  const [supplier] = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(and(eq(suppliers.id, supplierId), eq(suppliers.userId, userId)))
    .limit(1);
  if (!supplier) {
    return {
      hasUnbilled: false,
      count: 0,
      totalLitres: "0",
      totalAmount: "0.00",
      hasExistingInvoice: false,
    };
  }

  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));

  // Check if an invoice already exists for this supplier and current month
  const [existingInvoice] = await db
    .select({ id: supplierInvoices.id })
    .from(supplierInvoices)
    .where(
      and(
        eq(supplierInvoices.supplierId, supplierId),
        eq(supplierInvoices.userId, userId),
        eq(supplierInvoices.billingPeriodStart, period.start),
        eq(supplierInvoices.billingPeriodEnd, period.end),
      ),
    )
    .limit(1);

  // Purchases this month up to asOfDate that are PURCHASED and not yet billed in any invoice
  const unbilledPurchases = !existingInvoice
    ? await db
        .select({
          id: purchases.id,
          quantity: purchases.quantity,
          unitPrice: purchases.unitPrice,
          amount: sql<string>`(${purchases.quantity} * ${purchases.unitPrice})::numeric`,
        })
        .from(purchases)
        .where(
          and(
            eq(purchases.supplierId, supplierId),
            eq(purchases.status, "PURCHASED"),
            gte(purchases.purchaseDate, period.start),
            lte(purchases.purchaseDate, asOfDate),
          ),
        )
    : [];

  const totalLitresNum = unbilledPurchases.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
  const totalAmountNum = unbilledPurchases.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return {
    hasUnbilled: unbilledPurchases.length > 0,
    count: unbilledPurchases.length,
    totalLitres: totalLitresNum % 1 === 0 ? String(totalLitresNum) : totalLitresNum.toFixed(2),
    totalAmount: totalAmountNum.toFixed(2),
    hasExistingInvoice: Boolean(existingInvoice),
    existingInvoiceId: existingInvoice?.id,
  };
}

function supplierTrackerBaseWhere(
  date: string,
  userId: string,
  shift: "ALL" | "MORNING" | "EVENING" = "ALL",
) {
  const today = indiaBusinessDate();
  const conditions = [
    date <= today
      ? or(eq(suppliers.status, "ACTIVE"), isNotNull(purchases.id))
      : eq(suppliers.status, "ACTIVE"),
    eq(suppliers.userId, userId),
  ];

  if (shift !== "ALL") {
    conditions.push(eq(suppliers.timePreference, shift));
  }

  return conditions;
}

export async function getSupplierTrackerCounts(
  date: string,
  shift: "ALL" | "MORNING" | "EVENING",
  userId: string,
) {
  assertUserId(userId);
  return cachedQuery(
    `supplier-tracker-counts-${userId}-${date}-${shift}`,
    async () => {
      const [row] = await db
        .select({
          total: count(),
          purchasedCount: sql<number>`count(*) filter (where ${purchases.status} = 'PURCHASED')::int`,
          skippedCount: sql<number>`count(*) filter (where ${purchases.status} = 'SKIPPED')::int`,
        })
        .from(suppliers)
        .innerJoin(
          supplierSubscriptions,
          and(
            eq(supplierSubscriptions.supplierId, suppliers.id),
            lte(supplierSubscriptions.startDate, date),
            or(
              isNull(supplierSubscriptions.endDate),
              gte(supplierSubscriptions.endDate, date),
            ),
          ),
        )
        .leftJoin(
          purchases,
          and(
            eq(purchases.supplierId, suppliers.id),
            eq(purchases.purchaseDate, date),
            eq(purchases.milkType, supplierSubscriptions.milkType),
          ),
        )
        .where(and(...supplierTrackerBaseWhere(date, userId, shift)));

      const total = row?.total ?? 0;
      const purchasedCount = Number(row?.purchasedCount ?? 0);
      const skippedCount = Number(row?.skippedCount ?? 0);
      return {
        total,
        purchasedCount,
        skippedCount,
        markedCount: purchasedCount + skippedCount,
      };
    },
    { ttlSeconds: 60, tags: ["purchases", `supplier-tracker-${userId}-${date}`] },
  );
}

export async function listSupplierTrackerPage(
  options: SupplierTrackerPageOptions,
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

  const cacheKey = `supplier-tracker-page-${userId}-${options.date}-${requestedPage}-${pageSize}-${shift}-${status}-${milkType}-${sort}-${direction}-${query}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const conditions = supplierTrackerBaseWhere(options.date, userId, shift);

      if (query) {
        const pattern = `%${query}%`;
        const search = or(
          ilike(suppliers.name, pattern),
          ilike(suppliers.phone, pattern),
        );
        if (search) conditions.push(search);
      }

      const rawMilkTypes = String(milkType)
        .split(",")
        .map((m) => m.trim().toUpperCase())
        .filter((m): m is "COW" | "BUFFALO" => m === "COW" || m === "BUFFALO");

      if (rawMilkTypes.length === 1) {
        conditions.push(eq(supplierSubscriptions.milkType, rawMilkTypes[0]));
      } else if (rawMilkTypes.length > 1) {
        conditions.push(inArray(supplierSubscriptions.milkType, rawMilkTypes));
      }

      const rawStatuses = String(status)
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(
          (s): s is "UNMARKED" | "MARKED" | "PURCHASED" | "SKIPPED" =>
            s === "UNMARKED" || s === "MARKED" || s === "PURCHASED" || s === "SKIPPED",
        );

      if (rawStatuses.length === 1) {
        const s = rawStatuses[0];
        if (s === "UNMARKED") {
          conditions.push(isNull(purchases.id));
        } else if (s === "MARKED") {
          conditions.push(isNotNull(purchases.id));
        } else if (s === "PURCHASED" || s === "SKIPPED") {
          conditions.push(eq(purchases.status, s));
        }
      } else if (rawStatuses.length > 1) {
        const statusOrs: SQL[] = [];
        for (const s of rawStatuses) {
          if (s === "UNMARKED") {
            statusOrs.push(isNull(purchases.id));
          } else if (s === "MARKED") {
            statusOrs.push(isNotNull(purchases.id));
          } else if (s === "PURCHASED" || s === "SKIPPED") {
            statusOrs.push(eq(purchases.status, s));
          }
        }
        if (statusOrs.length > 0) {
          conditions.push(or(...statusOrs)!);
        }
      }

      const where = and(...conditions);

      const sortExpr = {
        name: suppliers.name,
        timePreference: suppliers.timePreference,
        quantity: sql`COALESCE(${purchases.quantity}, ${supplierSubscriptions.defaultQuantity})::numeric`,
        status: sql`CASE WHEN ${purchases.status} = 'PURCHASED' THEN 1 WHEN ${purchases.status} = 'SKIPPED' THEN 2 WHEN ${purchases.status} = 'CANCELLED' THEN 3 ELSE 0 END`,
      }[sort];

      const primaryOrder = direction === "asc" ? asc(sortExpr) : desc(sortExpr);

      const baseQuery = (limitVal: number, offsetVal: number) =>
        db
          .select({
            supplierId: suppliers.id,
            supplierName: suppliers.name,
            subscriptionId: supplierSubscriptions.id,
            milkType: supplierSubscriptions.milkType,
            defaultQuantity: supplierSubscriptions.defaultQuantity,
            unitPrice: supplierSubscriptions.costPerLitre,
            purchaseId: purchases.id,
            purchaseQuantity: purchases.quantity,
            purchaseStatus: purchases.status,
            timePreference: suppliers.timePreference,
          })
          .from(suppliers)
          .innerJoin(
            supplierSubscriptions,
            and(
              eq(supplierSubscriptions.supplierId, suppliers.id),
              lte(supplierSubscriptions.startDate, options.date),
              or(
                isNull(supplierSubscriptions.endDate),
                gte(supplierSubscriptions.endDate, options.date),
              ),
            ),
          )
          .leftJoin(
            purchases,
            and(
              eq(purchases.supplierId, suppliers.id),
              eq(purchases.purchaseDate, options.date),
              eq(purchases.milkType, supplierSubscriptions.milkType),
            ),
          )
          .where(where)
          .orderBy(
            primaryOrder,
            asc(suppliers.name),
            asc(supplierSubscriptions.milkType),
            asc(suppliers.id),
          )
          .limit(limitVal)
          .offset(offsetVal);

      const [initialRows, totalResult] = await Promise.all([
        baseQuery(pageSize, (requestedPage - 1) * pageSize),
        db
          .select({ value: count() })
          .from(suppliers)
          .innerJoin(
            supplierSubscriptions,
            and(
              eq(supplierSubscriptions.supplierId, suppliers.id),
              lte(supplierSubscriptions.startDate, options.date),
              or(
                isNull(supplierSubscriptions.endDate),
                gte(supplierSubscriptions.endDate, options.date),
              ),
            ),
          )
          .leftJoin(
            purchases,
            and(
              eq(purchases.supplierId, suppliers.id),
              eq(purchases.purchaseDate, options.date),
              eq(purchases.milkType, supplierSubscriptions.milkType),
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
    { ttlSeconds: 60, tags: ["purchases", `supplier-tracker-${userId}-${options.date}`] },
  );
}

export async function listSupplierTracker(date: string, userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `supplier-tracker-${userId}-${date}`,
    () =>
      db
        .select({
          supplierId: suppliers.id,
          supplierName: suppliers.name,
          subscriptionId: supplierSubscriptions.id,
          milkType: supplierSubscriptions.milkType,
          defaultQuantity: supplierSubscriptions.defaultQuantity,
          unitPrice: supplierSubscriptions.costPerLitre,
          purchaseId: purchases.id,
          purchaseQuantity: purchases.quantity,
          purchaseStatus: purchases.status,
          timePreference: suppliers.timePreference,
        })
        .from(suppliers)
        .innerJoin(
          supplierSubscriptions,
          and(
            eq(supplierSubscriptions.supplierId, suppliers.id),
            lte(supplierSubscriptions.startDate, date),
            or(isNull(supplierSubscriptions.endDate), gte(supplierSubscriptions.endDate, date)),
          ),
        )
        .leftJoin(
          purchases,
          and(
            eq(purchases.supplierId, suppliers.id),
            eq(purchases.purchaseDate, date),
            eq(purchases.milkType, supplierSubscriptions.milkType),
          ),
        )
        .where(
          and(
            date <= indiaBusinessDate()
              ? or(
                  eq(suppliers.status, "ACTIVE"),
                  isNotNull(purchases.id),
                )
              : eq(suppliers.status, "ACTIVE"),
            eq(suppliers.userId, userId),
          ),
        )
        .orderBy(asc(suppliers.name)),
    { ttlSeconds: 60, tags: ["purchases", `supplier-tracker-${userId}-${date}`] }
  );
}


export async function getMissedSupplierPurchaseDates(
  userId: string,
  today: string = indiaBusinessDate(),
  lookbackDays: number = 30,
): Promise<MissedTrackerDate[]> {
  assertUserId(userId);
  return cachedQuery(
    `missed-supplier-dates-${userId}-${today}`,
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
          COUNT(ss.id)::int AS total_expected,
          COUNT(p.id)::int AS total_recorded
        FROM dates d
        CROSS JOIN suppliers s
        INNER JOIN supplier_subscriptions ss ON ss.supplier_id = s.id
          AND ss.start_date <= d.check_date
          AND (ss.end_date IS NULL OR ss.end_date >= d.check_date)
        LEFT JOIN purchases p ON p.supplier_id = s.id
          AND p.purchase_date = d.check_date
          AND p.milk_type = ss.milk_type
        LEFT JOIN supplier_invoices si ON si.supplier_id = s.id
          AND si.billing_period_start <= d.check_date
          AND si.billing_period_end >= d.check_date
          AND si.status != 'CANCELLED'
        WHERE s.status = 'ACTIVE'
          AND s.user_id = ${userId}
          AND si.id IS NULL
        GROUP BY d.check_date
        HAVING COUNT(p.id) < COUNT(ss.id)
        ORDER BY d.check_date DESC;
      `);
      return res.rows.map((row: Record<string, unknown>) => ({
        date: String(row.date),
        totalExpected: Number(row.total_expected),
        totalRecorded: Number(row.total_recorded),
      }));
    },
    { ttlSeconds: 30, tags: ["purchases", `missed-supplier-dates-${userId}`] },
  );
}
