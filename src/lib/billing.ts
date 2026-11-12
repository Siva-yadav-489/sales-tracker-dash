import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, min, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { customerInvoices, supplierInvoices } from "@/db/schema/invoices";
import { suppliers } from "@/db/schema/suppliers";
import { customerSubscriptions, supplierSubscriptions } from "@/db/schema/subscriptions";

import { billingPeriod, indiaBusinessDate, mayGeneratePeriod, type BillingPeriod } from "./billing-utils";
import { cachedQuery } from "./cache";
import {
  calculatePageCount,
  clampPage,
  DEFAULT_PAGE_SIZE,
  type InvoicePaymentTypeFilter,
  type InvoiceSort,
  type InvoiceStatusFilter,
  type SortDirection,
} from "./pagination";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

type InvoiceKind = "customer" | "supplier";

async function createCustomerInvoice(
  customerId: string,
  _status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  // Find customer's subscription active during this period to know if they left mid-month
  const [sub] = await db
    .select({ endDate: customerSubscriptions.endDate })
    .from(customerSubscriptions)
    .where(
      and(
        eq(customerSubscriptions.customerId, customerId),
        lte(customerSubscriptions.startDate, period.end),
        or(isNull(customerSubscriptions.endDate), gte(customerSubscriptions.endDate, period.start)),
      ),
    )
    .orderBy(desc(customerSubscriptions.startDate))
    .limit(1);

  const serviceEnd = sub?.endDate && sub.endDate < period.end ? sub.endDate : period.end;
  if (!mayGeneratePeriod(period, serviceEnd)) return false;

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
      userId,
      billingPeriodStart: period.start,
      billingPeriodEnd: period.end,
      billableDays: totals?.billableDays ?? 0,
      amount: totals?.amount ?? "0",
      status: "ISSUED",
    })
    .onConflictDoNothing({ target: [customerInvoices.customerId, customerInvoices.billingPeriodStart, customerInvoices.billingPeriodEnd] })
    .returning({ id: customerInvoices.id });

  return Boolean(invoice);
}

async function createSupplierInvoice(
  supplierId: string,
  _status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  const [sub] = await db
    .select({ endDate: supplierSubscriptions.endDate })
    .from(supplierSubscriptions)
    .where(
      and(
        eq(supplierSubscriptions.supplierId, supplierId),
        lte(supplierSubscriptions.startDate, period.end),
        or(isNull(supplierSubscriptions.endDate), gte(supplierSubscriptions.endDate, period.start)),
      ),
    )
    .orderBy(desc(supplierSubscriptions.startDate))
    .limit(1);

  const serviceEnd = sub?.endDate && sub.endDate < period.end ? sub.endDate : period.end;
  if (!mayGeneratePeriod(period, serviceEnd)) return false;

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
      userId,
      billingPeriodStart: period.start,
      billingPeriodEnd: period.end,
      billableDays: totals?.billableDays ?? 0,
      amount: totals?.amount ?? "0",
      cowAmount: totals?.cowAmount ?? "0",
      buffaloAmount: totals?.buffaloAmount ?? "0",
      status: "ISSUED",
    })
    .onConflictDoNothing({ target: [supplierInvoices.supplierId, supplierInvoices.billingPeriodStart, supplierInvoices.billingPeriodEnd] })
    .returning({ id: supplierInvoices.id });

  return Boolean(invoice);
}

export type MissingDailyRecordsSummary = {
  hasMissing: boolean;
  supplierMissingDaysCount: number;
  customerMissingDaysCount: number;
  supplierMissingDates: string[];
  customerMissingDates: string[];
  supplierNames: string[];
  customerNames: string[];
  earliestDate: string | null;
  earliestTab: "suppliers" | "customers";
  message: string;
};

export async function checkMissingDailyRecords(
  year: number,
  month: number,
  userId: string,
): Promise<MissingDailyRecordsSummary> {
  assertUserId(userId);
  const period = billingPeriod(year, month);
  const today = indiaBusinessDate();

  if (period.end >= today) {
    return {
      hasMissing: false,
      supplierMissingDaysCount: 0,
      customerMissingDaysCount: 0,
      supplierMissingDates: [],
      customerMissingDates: [],
      supplierNames: [],
      customerNames: [],
      earliestDate: null,
      earliestTab: "suppliers",
      message: "",
    };
  }

  return cachedQuery(
    `missing-records-${userId}-${year}-${month}`,
    async () => {
      const [missingPurchases, missingDeliveries] = await Promise.all([
    db.execute(sql`
      WITH dates AS (
        SELECT generate_series(${period.start}::date, ${period.end}::date, '1 day'::interval)::date AS dt
      ),
      expected_purchases AS (
        SELECT 
          d.dt,
          s.id AS supplier_id,
          s.name AS supplier_name,
          ss.milk_type
        FROM dates d
        CROSS JOIN suppliers s
        INNER JOIN supplier_subscriptions ss 
          ON ss.supplier_id = s.id
          AND ss.start_date <= d.dt
          AND (ss.end_date IS NULL OR ss.end_date >= d.dt)
        WHERE s.status = 'ACTIVE'
          AND s.user_id = ${userId}
      )
      SELECT 
        ep.dt::text AS date,
        ep.supplier_id,
        ep.supplier_name,
        ep.milk_type
      FROM expected_purchases ep
      LEFT JOIN purchases p 
        ON p.supplier_id = ep.supplier_id 
        AND p.purchase_date = ep.dt 
        AND p.milk_type = ep.milk_type
      WHERE p.id IS NULL
      ORDER BY ep.dt, ep.supplier_name
    `),
    db.execute(sql`
      WITH dates AS (
        SELECT generate_series(${period.start}::date, ${period.end}::date, '1 day'::interval)::date AS dt
      ),
      expected_deliveries AS (
        SELECT 
          d.dt,
          c.id AS customer_id,
          c.name AS customer_name
        FROM dates d
        CROSS JOIN customers c
        INNER JOIN customer_subscriptions cs 
          ON cs.customer_id = c.id
          AND cs.start_date <= d.dt
          AND (cs.end_date IS NULL OR cs.end_date >= d.dt)
        WHERE c.status = 'ACTIVE'
          AND c.user_id = ${userId}
      )
      SELECT 
        ed.dt::text AS date,
        ed.customer_id,
        ed.customer_name
      FROM expected_deliveries ed
      LEFT JOIN deliveries dl 
        ON dl.customer_id = ed.customer_id 
        AND dl.delivery_date = ed.dt
      WHERE dl.id IS NULL
      ORDER BY ed.dt, ed.customer_name
    `),
  ]);

  const pRows = (missingPurchases.rows ?? []) as Array<{ date: string; supplier_name: string }>;
  const dRows = (missingDeliveries.rows ?? []) as Array<{ date: string; customer_name: string }>;

  const supplierDates = Array.from(new Set(pRows.map((r) => r.date))).sort();
  const supplierNames = Array.from(new Set(pRows.map((r) => r.supplier_name))).sort();

  const customerDates = Array.from(new Set(dRows.map((r) => r.date))).sort();
  const customerNames = Array.from(new Set(dRows.map((r) => r.customer_name))).sort();

  const hasMissing = supplierDates.length > 0 || customerDates.length > 0;

  let earliestDate: string | null = null;
  let earliestTab: "suppliers" | "customers" = "suppliers";

  if (supplierDates.length > 0 && customerDates.length > 0) {
    if (supplierDates[0] <= customerDates[0]) {
      earliestDate = supplierDates[0];
      earliestTab = "suppliers";
    } else {
      earliestDate = customerDates[0];
      earliestTab = "customers";
    }
  } else if (supplierDates.length > 0) {
    earliestDate = supplierDates[0];
    earliestTab = "suppliers";
  } else if (customerDates.length > 0) {
    earliestDate = customerDates[0];
    earliestTab = "customers";
  }

  const parts: string[] = [];
  if (supplierDates.length > 0) {
    parts.push(
      `Supplier purchases are missing for ${supplierDates.length} ${supplierDates.length === 1 ? "day" : "days"} (${supplierNames.join(", ")})`,
    );
  }
  if (customerDates.length > 0) {
    parts.push(
      `Customer deliveries are missing for ${customerDates.length} ${customerDates.length === 1 ? "day" : "days"} (${customerNames.join(", ")})`,
    );
  }

  return {
    hasMissing,
    supplierMissingDaysCount: supplierDates.length,
    customerMissingDaysCount: customerDates.length,
    supplierMissingDates: supplierDates,
    customerMissingDates: customerDates,
    supplierNames,
    customerNames,
    earliestDate,
    earliestTab,
    message: parts.join("; "),
  };
    },
    { ttlSeconds: 30, tags: [`billing-${userId}`] },
  );
}

export async function checkAllInvoicesGenerated(
  year: number,
  month: number,
  userId: string,
): Promise<boolean> {
  assertUserId(userId);
  const period = billingPeriod(year, month);

  return cachedQuery(
    `all-invoices-generated-${userId}-${year}-${month}`,
    async () => {
      const [missingCustomerInvoice, missingSupplierInvoice, existingCustInvoices, existingSuppInvoices] =
        await Promise.all([
          db.execute(sql`
            SELECT c.id FROM customers c
            WHERE c.user_id = ${userId}
              AND (
                EXISTS (
                  SELECT 1 FROM customer_subscriptions cs
                  WHERE cs.customer_id = c.id
                    AND cs.start_date <= ${period.end}
                    AND (cs.end_date IS NULL OR cs.end_date >= ${period.start})
                )
                OR EXISTS (
                  SELECT 1 FROM deliveries d
                  WHERE d.customer_id = c.id
                    AND d.delivery_date >= ${period.start}
                    AND d.delivery_date <= ${period.end}
                )
              )
              AND NOT EXISTS (
                SELECT 1 FROM customer_invoices ci
                WHERE ci.customer_id = c.id
                  AND ci.billing_period_start = ${period.start}
              )
            LIMIT 1;
          `),
          db.execute(sql`
            SELECT s.id FROM suppliers s
            WHERE s.user_id = ${userId}
              AND (
                EXISTS (
                  SELECT 1 FROM supplier_subscriptions ss
                  WHERE ss.supplier_id = s.id
                    AND ss.start_date <= ${period.end}
                    AND (ss.end_date IS NULL OR ss.end_date >= ${period.start})
                )
                OR EXISTS (
                  SELECT 1 FROM purchases p
                  WHERE p.supplier_id = s.id
                    AND p.purchase_date >= ${period.start}
                    AND p.purchase_date <= ${period.end}
                )
              )
              AND NOT EXISTS (
                SELECT 1 FROM supplier_invoices si
                WHERE si.supplier_id = s.id
                  AND si.billing_period_start = ${period.start}
              )
            LIMIT 1;
          `),
          db
            .select({ count: count() })
            .from(customerInvoices)
            .where(
              and(
                eq(customerInvoices.billingPeriodStart, period.start),
                eq(customerInvoices.userId, userId),
              ),
            ),
          db
            .select({ count: count() })
            .from(supplierInvoices)
            .where(
              and(
                eq(supplierInvoices.billingPeriodStart, period.start),
                eq(supplierInvoices.userId, userId),
              ),
            ),
        ]);

      const hasAnyInvoice =
        (existingCustInvoices[0]?.count ?? 0) > 0 || (existingSuppInvoices[0]?.count ?? 0) > 0;

      const hasMissing =
        (missingCustomerInvoice.rows?.length ?? 0) > 0 ||
        (missingSupplierInvoice.rows?.length ?? 0) > 0;

      return hasAnyInvoice && !hasMissing;
    },
    { ttlSeconds: 15, tags: [`billing-${userId}`, "invoices"] },
  );
}

export type GenerateInvoicesResult = {
  customerCreated: number;
  supplierCreated: number;
  totalCreated: number;
};

export async function generateInvoices(
  kind: "customer" | "supplier" | "all",
  year: number,
  month: number,
  userId: string,
): Promise<GenerateInvoicesResult> {
  assertUserId(userId);
  const missing = await checkMissingDailyRecords(year, month, userId);
  if (missing.hasMissing) {
    throw new Error(
      `Cannot generate invoices: Daily tracker records are not complete for this billing period (${missing.message}). Please fill all daily records first.`,
    );
  }

  const period = billingPeriod(year, month);
  let customerCreated = 0;
  let supplierCreated = 0;

  if (kind === "customer" || kind === "all") {
    const candidates = await db
      .selectDistinct({ id: customers.id, status: customers.status, userId: customers.userId })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(
        and(
          gte(deliveries.deliveryDate, period.start),
          lte(deliveries.deliveryDate, period.end),
          eq(customers.userId, userId),
        ),
      );
    for (const candidate of candidates) {
      if (await createCustomerInvoice(candidate.id, candidate.status, period, candidate.userId)) {
        customerCreated += 1;
      }
    }
  }

  if (kind === "supplier" || kind === "all") {
    const candidates = await db
      .selectDistinct({ id: suppliers.id, status: suppliers.status, userId: suppliers.userId })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(
        and(
          gte(purchases.purchaseDate, period.start),
          lte(purchases.purchaseDate, period.end),
          eq(suppliers.userId, userId),
        ),
      );
    for (const candidate of candidates) {
      if (await createSupplierInvoice(candidate.id, candidate.status, period, candidate.userId)) {
        supplierCreated += 1;
      }
    }
  }

  return {
    customerCreated,
    supplierCreated,
    totalCreated: customerCreated + supplierCreated,
  };
}

export async function generateSettlementInvoice(
  kind: InvoiceKind,
  partyId: string,
  asOfDate: string = indiaBusinessDate(),
  userId: string,
): Promise<{ invoiceId: string; created: boolean }> {
  assertUserId(userId);
  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));
  const serviceEnd = asOfDate < period.end ? asOfDate : period.end;

  if (kind === "customer") {
    const [customer] = await db
      .select({ userId: customers.userId })
      .from(customers)
      .where(and(eq(customers.id, partyId), eq(customers.userId, userId)))
      .limit(1);
    if (!customer) throw new Error("Customer not found.");

    const [existing] = await db
      .select({ id: customerInvoices.id })
      .from(customerInvoices)
      .where(
        and(
          eq(customerInvoices.customerId, partyId),
          eq(customerInvoices.billingPeriodStart, period.start),
          eq(customerInvoices.billingPeriodEnd, period.end),
          eq(customerInvoices.userId, userId),
        ),
      )
      .limit(1);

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
          eq(deliveries.customerId, partyId),
          gte(deliveries.deliveryDate, period.start),
          lte(deliveries.deliveryDate, serviceEnd),
        ),
      );

    const [invoice] = await db
      .insert(customerInvoices)
      .values({
        customerId: partyId,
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
      const [existingAfterConflict] = await db
        .select({ id: customerInvoices.id })
        .from(customerInvoices)
        .where(
          and(
            eq(customerInvoices.customerId, partyId),
            eq(customerInvoices.billingPeriodStart, period.start),
            eq(customerInvoices.billingPeriodEnd, period.end),
            eq(customerInvoices.userId, userId),
          ),
        )
        .limit(1);
      return { invoiceId: existingAfterConflict!.id, created: false };
    }

    return { invoiceId: invoice.id, created: true };
  }

  const [supplier] = await db
    .select({ userId: suppliers.userId })
    .from(suppliers)
    .where(and(eq(suppliers.id, partyId), eq(suppliers.userId, userId)))
    .limit(1);
  if (!supplier) throw new Error("Supplier not found.");

  const [existing] = await db
    .select({ id: supplierInvoices.id })
    .from(supplierInvoices)
    .where(
      and(
        eq(supplierInvoices.supplierId, partyId),
        eq(supplierInvoices.billingPeriodStart, period.start),
        eq(supplierInvoices.billingPeriodEnd, period.end),
        eq(supplierInvoices.userId, userId),
      ),
    )
    .limit(1);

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
        eq(purchases.supplierId, partyId),
        gte(purchases.purchaseDate, period.start),
        lte(purchases.purchaseDate, serviceEnd),
      ),
    );

  const [invoice] = await db
    .insert(supplierInvoices)
    .values({
      supplierId: partyId,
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
    const [existingAfterConflict] = await db
      .select({ id: supplierInvoices.id })
      .from(supplierInvoices)
      .where(
        and(
          eq(supplierInvoices.supplierId, partyId),
          eq(supplierInvoices.billingPeriodStart, period.start),
          eq(supplierInvoices.billingPeriodEnd, period.end),
          eq(supplierInvoices.userId, userId),
        ),
      )
      .limit(1);
    return { invoiceId: existingAfterConflict!.id, created: false };
  }

  return { invoiceId: invoice.id, created: true };
}

export type InvoiceTableRow = {
  invoice: {
    id: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
    billableDays: number;
    amount: string;
    status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
    paymentType: "CASH" | "UPI" | null;
    paidAt: Date | null;
  };
  partyName: string;
};

export type InvoiceTabCounts = {
  customerCount: number;
  supplierCount: number;
};

export async function getInvoiceCounts(
  year: number,
  month: number,
  userId: string,
): Promise<InvoiceTabCounts> {
  assertUserId(userId);
  const period = billingPeriod(year, month);
  return cachedQuery(
    `invoice-counts-${userId}-${period.start}`,
    async () => {
      const [custRes, suppRes] = await Promise.all([
        db
          .select({ count: count() })
          .from(customerInvoices)
          .where(
            and(
              eq(customerInvoices.billingPeriodStart, period.start),
              eq(customerInvoices.userId, userId),
            ),
          ),
        db
          .select({ count: count() })
          .from(supplierInvoices)
          .where(
            and(
              eq(supplierInvoices.billingPeriodStart, period.start),
              eq(supplierInvoices.userId, userId),
            ),
          ),
      ]);
      return {
        customerCount: custRes[0]?.count ?? 0,
        supplierCount: suppRes[0]?.count ?? 0,
      };
    },
    { ttlSeconds: 60, tags: ["invoices", `invoices-${userId}`, `billing-${userId}`] },
  );
}

export type ListInvoicesPageOptions = {
  kind: InvoiceKind;
  year: number;
  month: number;
  page?: number;
  pageSize?: number;
  query?: string;
  status?: InvoiceStatusFilter | InvoiceStatusFilter[];
  paymentType?: InvoicePaymentTypeFilter | InvoicePaymentTypeFilter[];
  sort?: InvoiceSort;
  direction?: SortDirection;
};

export type ListInvoicesPageResult = {
  rows: InvoiceTableRow[];
  total: number;
  filteredTotal: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export async function listInvoicesPage(
  options: ListInvoicesPageOptions,
  userId: string,
): Promise<ListInvoicesPageResult> {
  assertUserId(userId);
  const {
    kind,
    year,
    month,
    page: requestedPage = 1,
    pageSize = DEFAULT_PAGE_SIZE,
    query = "",
    sort = "partyName",
    direction = "asc",
  } = options;

  const rawStatus = options.status;
  const statusList = (Array.isArray(rawStatus)
    ? rawStatus
    : rawStatus
      ? [rawStatus]
      : []
  ).filter(
    (s): s is "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED" =>
      s !== "ALL" && ["ISSUED", "PAID", "OVERDUE", "CANCELLED"].includes(s),
  );

  const rawPayment = options.paymentType;
  const paymentTypeList = (Array.isArray(rawPayment)
    ? rawPayment
    : rawPayment
      ? [rawPayment]
      : []
  ).filter(
    (p): p is "CASH" | "UPI" =>
      p !== "ALL" && (p === "CASH" || p === "UPI"),
  );

  const period = billingPeriod(year, month);
  const cleanQuery = query.trim().slice(0, 100);
  const statusKey = statusList.slice().sort().join(",");
  const paymentKey = paymentTypeList.slice().sort().join(",");

  const cacheKey = `invoices-page-${kind}-${userId}-${period.start}-${requestedPage}-${pageSize}-${cleanQuery}-${statusKey}-${paymentKey}-${sort}-${direction}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const isCustomer = kind === "customer";
      const isDesc = direction === "desc";

      if (isCustomer) {
        const conditions = [
          eq(customerInvoices.billingPeriodStart, period.start),
          eq(customerInvoices.userId, userId),
        ];

        if (cleanQuery) {
          const escaped = cleanQuery.replace(/[%_\\]/g, "\\$&");
          conditions.push(
            or(
              ilike(customers.name, `%${escaped}%`),
              ilike(customers.phone, `%${escaped}%`),
            )!,
          );
        }

        if (statusList.length === 1) {
          conditions.push(eq(customerInvoices.status, statusList[0]));
        } else if (statusList.length > 1) {
          conditions.push(inArray(customerInvoices.status, statusList));
        }

        if (paymentTypeList.length === 1) {
          conditions.push(eq(customerInvoices.paymentType, paymentTypeList[0]));
        } else if (paymentTypeList.length > 1) {
          conditions.push(inArray(customerInvoices.paymentType, paymentTypeList));
        }

        const whereClause = and(...conditions);

        const [countResult] = await db
          .select({ count: count() })
          .from(customerInvoices)
          .innerJoin(customers, eq(customerInvoices.customerId, customers.id))
          .where(whereClause);

        const filteredTotal = countResult?.count ?? 0;
        const pageCount = calculatePageCount(filteredTotal, pageSize);
        const clampedPage = clampPage(requestedPage, filteredTotal, pageSize);
        const offset = (clampedPage - 1) * pageSize;

        if (filteredTotal === 0) {
          return {
            rows: [],
            total: filteredTotal,
            filteredTotal: 0,
            page: clampedPage,
            pageSize,
            pageCount,
          };
        }

        const primaryOrder = (() => {
          switch (sort) {
            case "billableDays":
              return isDesc ? desc(customerInvoices.billableDays) : asc(customerInvoices.billableDays);
            case "amount":
              return isDesc ? desc(customerInvoices.amount) : asc(customerInvoices.amount);
            case "paymentType":
              return isDesc ? desc(customerInvoices.paymentType) : asc(customerInvoices.paymentType);
            case "status":
              return isDesc ? desc(customerInvoices.status) : asc(customerInvoices.status);
            case "paidAt":
              return isDesc ? desc(customerInvoices.paidAt) : asc(customerInvoices.paidAt);
            case "partyName":
            default:
              return isDesc ? desc(customers.name) : asc(customers.name);
          }
        })();

        const rawRows = await db
          .select({
            invoice: {
              id: customerInvoices.id,
              billingPeriodStart: customerInvoices.billingPeriodStart,
              billingPeriodEnd: customerInvoices.billingPeriodEnd,
              billableDays: customerInvoices.billableDays,
              amount: customerInvoices.amount,
              status: customerInvoices.status,
              paymentType: customerInvoices.paymentType,
              paidAt: customerInvoices.paidAt,
            },
            partyName: customers.name,
          })
          .from(customerInvoices)
          .innerJoin(customers, eq(customerInvoices.customerId, customers.id))
          .where(whereClause)
          .orderBy(primaryOrder, asc(customers.name), asc(customerInvoices.id))
          .limit(pageSize)
          .offset(offset);

        return {
          rows: rawRows,
          total: filteredTotal,
          filteredTotal,
          page: clampedPage,
          pageSize,
          pageCount,
        };
      }

      // Supplier branch
      const conditions = [
        eq(supplierInvoices.billingPeriodStart, period.start),
        eq(supplierInvoices.userId, userId),
      ];

      if (cleanQuery) {
        const escaped = cleanQuery.replace(/[%_\\]/g, "\\$&");
        conditions.push(
          or(
            ilike(suppliers.name, `%${escaped}%`),
            ilike(suppliers.phone, `%${escaped}%`),
          )!,
        );
      }

      if (statusList.length === 1) {
        conditions.push(eq(supplierInvoices.status, statusList[0]));
      } else if (statusList.length > 1) {
        conditions.push(inArray(supplierInvoices.status, statusList));
      }

      if (paymentTypeList.length === 1) {
        conditions.push(eq(supplierInvoices.paymentType, paymentTypeList[0]));
      } else if (paymentTypeList.length > 1) {
        conditions.push(inArray(supplierInvoices.paymentType, paymentTypeList));
      }

      const whereClause = and(...conditions);

      const [countResult] = await db
        .select({ count: count() })
        .from(supplierInvoices)
        .innerJoin(suppliers, eq(supplierInvoices.supplierId, suppliers.id))
        .where(whereClause);

      const filteredTotal = countResult?.count ?? 0;
      const pageCount = calculatePageCount(filteredTotal, pageSize);
      const clampedPage = clampPage(requestedPage, filteredTotal, pageSize);
      const offset = (clampedPage - 1) * pageSize;

      if (filteredTotal === 0) {
        return {
          rows: [],
          total: filteredTotal,
          filteredTotal: 0,
          page: clampedPage,
          pageSize,
          pageCount,
        };
      }

      const primaryOrder = (() => {
        switch (sort) {
          case "billableDays":
            return isDesc ? desc(supplierInvoices.billableDays) : asc(supplierInvoices.billableDays);
          case "amount":
            return isDesc ? desc(supplierInvoices.amount) : asc(supplierInvoices.amount);
          case "paymentType":
            return isDesc ? desc(supplierInvoices.paymentType) : asc(supplierInvoices.paymentType);
          case "status":
            return isDesc ? desc(supplierInvoices.status) : asc(supplierInvoices.status);
          case "paidAt":
            return isDesc ? desc(supplierInvoices.paidAt) : asc(supplierInvoices.paidAt);
          case "partyName":
          default:
            return isDesc ? desc(suppliers.name) : asc(suppliers.name);
        }
      })();

      const rawRows = await db
        .select({
          invoice: {
            id: supplierInvoices.id,
            billingPeriodStart: supplierInvoices.billingPeriodStart,
            billingPeriodEnd: supplierInvoices.billingPeriodEnd,
            billableDays: supplierInvoices.billableDays,
            amount: supplierInvoices.amount,
            status: supplierInvoices.status,
            paymentType: supplierInvoices.paymentType,
            paidAt: supplierInvoices.paidAt,
          },
          partyName: suppliers.name,
        })
        .from(supplierInvoices)
        .innerJoin(suppliers, eq(supplierInvoices.supplierId, suppliers.id))
        .where(whereClause)
        .orderBy(primaryOrder, asc(suppliers.name), asc(supplierInvoices.id))
        .limit(pageSize)
        .offset(offset);

      return {
        rows: rawRows,
        total: filteredTotal,
        filteredTotal,
        page: clampedPage,
        pageSize,
        pageCount,
      };
    },
    { ttlSeconds: 60, tags: ["invoices", `invoices-${userId}`, `billing-${userId}`] },
  );
}

export async function listInvoices(kind: InvoiceKind, year: number, month: number, userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `invoices-${kind}-${userId}-${year}-${month}`,
    async () => {
      const period = billingPeriod(year, month);
      if (kind === "customer") {
        return db
          .select({ invoice: customerInvoices, partyName: customers.name })
          .from(customerInvoices)
          .innerJoin(customers, eq(customerInvoices.customerId, customers.id))
          .where(
            and(
              eq(customerInvoices.billingPeriodStart, period.start),
              eq(customerInvoices.userId, userId),
            ),
          )
          .orderBy(asc(customers.name));
      }
      return db
        .select({ invoice: supplierInvoices, partyName: suppliers.name })
        .from(supplierInvoices)
        .innerJoin(suppliers, eq(supplierInvoices.supplierId, suppliers.id))
        .where(
          and(
            eq(supplierInvoices.billingPeriodStart, period.start),
            eq(supplierInvoices.userId, userId),
          ),
        )
        .orderBy(asc(suppliers.name));
    },
    { ttlSeconds: 60, tags: ["invoices", `invoices-${userId}`] }
  );
}

export type InvoicePartyItem = {
  id: string;
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  status: string;
  milkType?: string | null;
};

export async function getInvoice(kind: "customer", invoiceId: string, userId: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect;
  partyName: string;
  partyPhone: string | null;
  partyAddress: string | null;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
} | null>;
export async function getInvoice(kind: "supplier", invoiceId: string, userId: string): Promise<{
  invoice: typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string | null;
  partyAddress: string | null;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
} | null>;
export async function getInvoice(kind: InvoiceKind, invoiceId: string, userId: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect | typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string | null;
  partyAddress: string | null;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
} | null> {
  assertUserId(userId);
  if (kind === "customer") {
    const where = and(
      eq(customerInvoices.id, invoiceId),
      eq(customerInvoices.userId, userId),
    );
    const [invoice] = await db
      .select({
        invoice: customerInvoices,
        partyName: customers.name,
        partyPhone: customers.phone,
        partyAddress: customers.address,
        rawMilkType: customers.milkType,
      })
      .from(customerInvoices)
      .innerJoin(customers, eq(customerInvoices.customerId, customers.id))
      .where(where)
      .limit(1);
    if (!invoice) return null;

    // Daily records are the source of truth for business activity.
    // Query all recorded deliveries for this customer during the invoice's billing period.
    const deliveryRows = await db
      .select({
        id: deliveries.id,
        serviceDate: deliveries.deliveryDate,
        quantity: deliveries.quantity,
        unitPrice: deliveries.unitPrice,
        status: deliveries.status,
        milkType: deliveries.milkType,
        amount: sql<string>`case when ${deliveries.status} = 'DELIVERED' then (${deliveries.quantity} * ${deliveries.unitPrice})::numeric(14,2) else 0.00 end`,
      })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.customerId, invoice.invoice.customerId),
          gte(deliveries.deliveryDate, invoice.invoice.billingPeriodStart),
          lte(deliveries.deliveryDate, invoice.invoice.billingPeriodEnd),
        ),
      )
      .orderBy(asc(deliveries.deliveryDate));

    const items: InvoicePartyItem[] = deliveryRows.map((d) => ({
      id: d.id,
      serviceDate: d.serviceDate,
      quantity: d.quantity,
      unitPrice: d.unitPrice,
      amount: d.amount,
      status: d.status,
      milkType: d.milkType,
    }));

    // Determine active date boundaries (when customer joined or left mid-month)
    const subs = await db
      .select({
        startDate: customerSubscriptions.startDate,
        endDate: customerSubscriptions.endDate,
      })
      .from(customerSubscriptions)
      .where(
        and(
          eq(customerSubscriptions.customerId, invoice.invoice.customerId),
          lte(customerSubscriptions.startDate, invoice.invoice.billingPeriodEnd),
          or(
            isNull(customerSubscriptions.endDate),
            gte(customerSubscriptions.endDate, invoice.invoice.billingPeriodStart),
          ),
        ),
      )
      .orderBy(asc(customerSubscriptions.startDate));

    const [allTimeFirstSub] = await db
      .select({ startDate: min(customerSubscriptions.startDate) })
      .from(customerSubscriptions)
      .where(eq(customerSubscriptions.customerId, invoice.invoice.customerId));

    const joinDate = allTimeFirstSub?.startDate;
    let activeStartDate =
      joinDate && joinDate > invoice.invoice.billingPeriodStart
        ? joinDate
        : invoice.invoice.billingPeriodStart;

    const hasOpenSub = subs.some((s) => !s.endDate);
    const latestSubEnd = subs.reduce<string | null>((maxDate, s) => {
      if (!s.endDate) return null;
      if (!maxDate || s.endDate > maxDate) return s.endDate;
      return maxDate;
    }, null);

    let activeEndDate = invoice.invoice.billingPeriodEnd;
    if (!hasOpenSub && latestSubEnd && latestSubEnd < invoice.invoice.billingPeriodEnd) {
      activeEndDate = latestSubEnd;
    }

    if (items.length > 0) {
      if (items[0].serviceDate < activeStartDate) {
        activeStartDate = items[0].serviceDate;
      }
      if (items[items.length - 1].serviceDate > activeEndDate) {
        activeEndDate = items[items.length - 1].serviceDate;
      }
    }

    const milkType = invoice.rawMilkType === "BUFFALO" ? "Buffalo Milk" : "Cow Milk";
    return {
      invoice: invoice.invoice,
      partyName: invoice.partyName,
      partyPhone: invoice.partyPhone,
      partyAddress: invoice.partyAddress,
      items,
      milkType,
      activeStartDate,
      activeEndDate,
    };
  }
  const where = and(
    eq(supplierInvoices.id, invoiceId),
    eq(supplierInvoices.userId, userId),
  );
  const [invoice] = await db
    .select({
      invoice: supplierInvoices,
      partyName: suppliers.name,
      partyPhone: suppliers.phone,
      partyAddress: suppliers.address,
    })
    .from(supplierInvoices)
    .innerJoin(suppliers, eq(supplierInvoices.supplierId, suppliers.id))
    .where(where)
    .limit(1);
  if (!invoice) return null;

  // Daily records are the source of truth for business activity.
  // Query all recorded purchases for this supplier during the invoice's billing period.
  const purchaseRows = await db
    .select({
      id: purchases.id,
      serviceDate: purchases.purchaseDate,
      quantity: purchases.quantity,
      unitPrice: purchases.unitPrice,
      status: purchases.status,
      milkType: purchases.milkType,
      amount: sql<string>`case when ${purchases.status} = 'PURCHASED' then (${purchases.quantity} * ${purchases.unitPrice})::numeric(14,2) else 0.00 end`,
    })
    .from(purchases)
    .where(
      and(
        eq(purchases.supplierId, invoice.invoice.supplierId),
        gte(purchases.purchaseDate, invoice.invoice.billingPeriodStart),
        lte(purchases.purchaseDate, invoice.invoice.billingPeriodEnd),
      ),
    )
    .orderBy(asc(purchases.purchaseDate));

  const items: InvoicePartyItem[] = purchaseRows.map((p) => ({
    id: p.id,
    serviceDate: p.serviceDate,
    quantity: p.quantity,
    unitPrice: p.unitPrice,
    amount: p.amount,
    status: p.status,
    milkType: p.milkType,
  }));

  // Determine active date boundaries (when supplier joined or left mid-month)
  const subs = await db
    .select({
      startDate: supplierSubscriptions.startDate,
      endDate: supplierSubscriptions.endDate,
    })
    .from(supplierSubscriptions)
    .where(
      and(
        eq(supplierSubscriptions.supplierId, invoice.invoice.supplierId),
        lte(supplierSubscriptions.startDate, invoice.invoice.billingPeriodEnd),
        or(
          isNull(supplierSubscriptions.endDate),
          gte(supplierSubscriptions.endDate, invoice.invoice.billingPeriodStart),
        ),
      ),
    )
    .orderBy(asc(supplierSubscriptions.startDate));

  const [allTimeFirstSub] = await db
    .select({ startDate: min(supplierSubscriptions.startDate) })
    .from(supplierSubscriptions)
    .where(eq(supplierSubscriptions.supplierId, invoice.invoice.supplierId));

  const joinDate = allTimeFirstSub?.startDate;
  let activeStartDate =
    joinDate && joinDate > invoice.invoice.billingPeriodStart
      ? joinDate
      : invoice.invoice.billingPeriodStart;

  const hasOpenSub = subs.some((s) => !s.endDate);
  const latestSubEnd = subs.reduce<string | null>((maxDate, s) => {
    if (!s.endDate) return null;
    if (!maxDate || s.endDate > maxDate) return s.endDate;
    return maxDate;
  }, null);

  let activeEndDate = invoice.invoice.billingPeriodEnd;
  if (!hasOpenSub && latestSubEnd && latestSubEnd < invoice.invoice.billingPeriodEnd) {
    activeEndDate = latestSubEnd;
  }

  if (items.length > 0) {
    if (items[0].serviceDate < activeStartDate) {
      activeStartDate = items[0].serviceDate;
    }
    if (items[items.length - 1].serviceDate > activeEndDate) {
      activeEndDate = items[items.length - 1].serviceDate;
    }
  }

  const hasCow = Number(invoice.invoice.cowAmount) > 0 || items.some((it) => it.milkType === "COW" && it.status === "PURCHASED");
  const hasBuffalo = Number(invoice.invoice.buffaloAmount) > 0 || items.some((it) => it.milkType === "BUFFALO" && it.status === "PURCHASED");
  let milkType = "Cow Milk";
  if (hasCow && hasBuffalo) milkType = "Cow & Buffalo Milk";
  else if (hasBuffalo) milkType = "Buffalo Milk";
  else if (hasCow) milkType = "Cow Milk";
  else {
    const [sub] = await db
      .select({ milkType: supplierSubscriptions.milkType })
      .from(supplierSubscriptions)
      .where(eq(supplierSubscriptions.supplierId, invoice.invoice.supplierId))
      .limit(1);
    if (sub?.milkType === "BUFFALO") milkType = "Buffalo Milk";
  }
  return { ...invoice, items, milkType, activeStartDate, activeEndDate };
}

export async function updateInvoiceStatus(
  kind: InvoiceKind,
  invoiceId: string,
  status: "ISSUED" | "PAID" | "CANCELLED",
  paymentType: "CASH" | "UPI" | undefined,
  userId: string,
) {
  assertUserId(userId);
  const values =
    status === "PAID"
      ? { status, paidAt: new Date(), paymentType: paymentType ?? "CASH" }
      : { status, paidAt: null, paymentType: null };
  if (kind === "customer") {
    const where = and(
      eq(customerInvoices.id, invoiceId),
      eq(customerInvoices.userId, userId),
    );
    const [result] = await db
      .update(customerInvoices)
      .set(values)
      .where(where)
      .returning({ id: customerInvoices.id });
    if (!result) throw new Error("Customer invoice not found or access denied.");
  } else {
    const where = and(
      eq(supplierInvoices.id, invoiceId),
      eq(supplierInvoices.userId, userId),
    );
    const [result] = await db
      .update(supplierInvoices)
      .set(values)
      .where(where)
      .returning({ id: supplierInvoices.id });
    if (!result) throw new Error("Supplier invoice not found or access denied.");
  }
}

export type EntityInvoiceRow = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billableDays: number;
  amount: string;
  status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paymentType: "CASH" | "UPI" | null;
  paidAt: Date | null;
  dueDate: string | null;
  createdAt: Date;
};

export async function getCustomerInvoices(
  customerId: string,
  userId: string,
): Promise<EntityInvoiceRow[]> {
  assertUserId(userId);
  const where = and(
    eq(customerInvoices.customerId, customerId),
    eq(customerInvoices.userId, userId),
  );
  return db
    .select({
      id: customerInvoices.id,
      billingPeriodStart: customerInvoices.billingPeriodStart,
      billingPeriodEnd: customerInvoices.billingPeriodEnd,
      billableDays: customerInvoices.billableDays,
      amount: customerInvoices.amount,
      status: customerInvoices.status,
      paymentType: customerInvoices.paymentType,
      paidAt: customerInvoices.paidAt,
      dueDate: customerInvoices.dueDate,
      createdAt: customerInvoices.createdAt,
    })
    .from(customerInvoices)
    .where(where)
    .orderBy(desc(customerInvoices.billingPeriodStart));
}

export async function getSupplierInvoices(
  supplierId: string,
  userId: string,
): Promise<EntityInvoiceRow[]> {
  assertUserId(userId);
  const where = and(
    eq(supplierInvoices.supplierId, supplierId),
    eq(supplierInvoices.userId, userId),
  );
  return db
    .select({
      id: supplierInvoices.id,
      billingPeriodStart: supplierInvoices.billingPeriodStart,
      billingPeriodEnd: supplierInvoices.billingPeriodEnd,
      billableDays: supplierInvoices.billableDays,
      amount: supplierInvoices.amount,
      status: supplierInvoices.status,
      paymentType: supplierInvoices.paymentType,
      paidAt: supplierInvoices.paidAt,
      dueDate: supplierInvoices.dueDate,
      createdAt: supplierInvoices.createdAt,
    })
    .from(supplierInvoices)
    .where(where)
    .orderBy(desc(supplierInvoices.billingPeriodStart));
}

