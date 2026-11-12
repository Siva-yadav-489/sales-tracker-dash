import { and, asc, count, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { suppliers } from "@/db/schema/suppliers";

import { cachedQuery } from "./cache";
import { clampPage, DEFAULT_PAGE_SIZE, type SortDirection } from "./pagination";
import { inclusiveDayCount, type StatisticsRange } from "./statistics-utils";

const zero = "0";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

export type StatisticsBreakdownSort = "period" | "litres" | "amount";
export type CombinedBreakdownSort = "period" | "purchasedLitres" | "soldLitres" | "grossProfit";

export type StatisticsFilters = {
  range: StatisticsRange;
  shift: "ALL" | "MORNING" | "EVENING";
  milkType: "ALL" | "COW" | "BUFFALO";
  query?: string;
};

export type BreakdownPageOptions<TSort extends string = StatisticsBreakdownSort> = {
  page: number;
  pageSize: number;
  sort: TSort;
  direction: SortDirection;
};

export type BreakdownRow = {
  period: string;
  litres: string;
  amount: string;
};

export type PaginatedBreakdown<TRow = BreakdownRow> = {
  rows: TRow[];
  total: number;
  page: number;
};

export type CombinedBreakdownRow = {
  period: string;
  purchasedLitres: string;
  soldLitres: string;
  grossProfit: string;
};

function buildCustomerWhere(filters: StatisticsFilters, userId: string) {
  const conditions: SQL[] = [
    eq(deliveries.status, "DELIVERED"),
    gte(deliveries.deliveryDate, filters.range.start),
    lte(deliveries.deliveryDate, filters.range.end),
    eq(customers.userId, userId),
  ];
  if (filters.shift !== "ALL") {
    conditions.push(eq(customers.timePreference, filters.shift));
  }
  if (filters.milkType !== "ALL") {
    conditions.push(eq(deliveries.milkType, filters.milkType));
  }
  return conditions;
}

function buildSupplierWhere(filters: StatisticsFilters, userId: string) {
  const conditions: SQL[] = [
    eq(purchases.status, "PURCHASED"),
    gte(purchases.purchaseDate, filters.range.start),
    lte(purchases.purchaseDate, filters.range.end),
    eq(suppliers.userId, userId),
  ];
  if (filters.shift !== "ALL") {
    conditions.push(eq(suppliers.timePreference, filters.shift));
  }
  if (filters.milkType !== "ALL") {
    conditions.push(eq(purchases.milkType, filters.milkType));
  }
  return conditions;
}

function resolveBreakdownOrder(
  periodExpr: SQL<string>,
  litresExpr: SQL<string>,
  amountExpr: SQL<string>,
  sort: StatisticsBreakdownSort,
  direction: SortDirection,
) {
  const sortMap: Record<StatisticsBreakdownSort, SQL<string>> = {
    period: periodExpr,
    litres: litresExpr,
    amount: amountExpr,
  };
  const primary = sortMap[sort];
  return direction === "asc" ? asc(primary) : desc(primary);
}

export async function getCustomerStatisticsPage(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions,
  monthlyOpts: BreakdownPageOptions,
  userId: string,
) {
  assertUserId(userId);
  const queryText = filters.query?.trim() ?? "";
  const dailyPageSize = dailyOpts.pageSize > 0 ? dailyOpts.pageSize : DEFAULT_PAGE_SIZE;
  const monthlyPageSize = monthlyOpts.pageSize > 0 ? monthlyOpts.pageSize : DEFAULT_PAGE_SIZE;

  const cacheKey = `stats-customers-${userId}-${filters.range.start}-${filters.range.end}-${filters.shift}-${filters.milkType}-${queryText}-${dailyOpts.page}-${dailyOpts.sort}-${dailyOpts.direction}-${monthlyOpts.page}-${monthlyOpts.sort}-${monthlyOpts.direction}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const baseConditions = buildCustomerWhere(filters, userId);
      const deliveredWhere = and(...baseConditions);

      const activeCustomerConditions: SQL[] = [
        eq(customers.status, "ACTIVE"),
        eq(customers.userId, userId),
      ];
      if (filters.shift !== "ALL") {
        activeCustomerConditions.push(eq(customers.timePreference, filters.shift));
      }
      if (filters.milkType !== "ALL") {
        activeCustomerConditions.push(eq(customers.milkType, filters.milkType));
      }

      const days = inclusiveDayCount(filters.range.start, filters.range.end);
      const dayExpr = sql<string>`to_char(${deliveries.deliveryDate}, 'YYYY-MM-DD')`;
      const monthExpr = sql<string>`to_char(date_trunc('month', ${deliveries.deliveryDate}), 'YYYY-MM')`;
      const litresExpr = sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`;
      const amountExpr = sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`;

      const dailyConditions = [...baseConditions];
      const monthlyConditions = [...baseConditions];
      if (queryText) {
        const pattern = `%${queryText}%`;
        dailyConditions.push(ilike(dayExpr, pattern));
        monthlyConditions.push(ilike(monthExpr, pattern));
      }
      const dailyWhere = and(...dailyConditions);
      const monthlyWhere = and(...monthlyConditions);

      const dailyOrder = resolveBreakdownOrder(
        dayExpr,
        litresExpr,
        amountExpr,
        dailyOpts.sort,
        dailyOpts.direction,
      );
      const monthlyOrder = resolveBreakdownOrder(
        monthExpr,
        litresExpr,
        amountExpr,
        monthlyOpts.sort,
        monthlyOpts.direction,
      );

      const fetchDailyPage = (limitVal: number, offsetVal: number) =>
        db
          .select({
            period: dayExpr,
            litres: litresExpr,
            amount: amountExpr,
          })
          .from(deliveries)
          .innerJoin(customers, eq(deliveries.customerId, customers.id))
          .where(dailyWhere)
          .groupBy(deliveries.deliveryDate)
          .orderBy(dailyOrder, desc(dayExpr))
          .limit(limitVal)
          .offset(offsetVal);

      const fetchMonthlyPage = (limitVal: number, offsetVal: number) =>
        db
          .select({
            period: monthExpr,
            litres: litresExpr,
            amount: amountExpr,
          })
          .from(deliveries)
          .innerJoin(customers, eq(deliveries.customerId, customers.id))
          .where(monthlyWhere)
          .groupBy(monthExpr)
          .orderBy(monthlyOrder, desc(monthExpr))
          .limit(limitVal)
          .offset(offsetVal);

      const requestedDailyPage = dailyOpts.page > 0 ? dailyOpts.page : 1;
      const requestedMonthlyPage = monthlyOpts.page > 0 ? monthlyOpts.page : 1;

      const [[active], [totals], [dailyCountRow], initialDaily, [monthlyCountRow], initialMonthly] =
        await Promise.all([
          db.select({ count: count() }).from(customers).where(and(...activeCustomerConditions)),
          db
            .select({
              litres: litresExpr,
              sales: amountExpr,
              averageLitresPerDay: sql<string>`coalesce(sum(${deliveries.quantity}) / ${days}, 0)::numeric`,
              averageSalesPrice: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}) / nullif(sum(${deliveries.quantity}), 0), 0)::numeric`,
            })
            .from(deliveries)
            .innerJoin(customers, eq(deliveries.customerId, customers.id))
            .where(deliveredWhere),
          db
            .select({
              total: sql<number>`count(distinct ${deliveries.deliveryDate})::int`,
            })
            .from(deliveries)
            .innerJoin(customers, eq(deliveries.customerId, customers.id))
            .where(dailyWhere),
          fetchDailyPage(dailyPageSize, (requestedDailyPage - 1) * dailyPageSize),
          db
            .select({
              total: sql<number>`count(distinct ${monthExpr})::int`,
            })
            .from(deliveries)
            .innerJoin(customers, eq(deliveries.customerId, customers.id))
            .where(monthlyWhere),
          fetchMonthlyPage(monthlyPageSize, (requestedMonthlyPage - 1) * monthlyPageSize),
        ]);

      const dailyTotal = Number(dailyCountRow?.total ?? 0);
      const effectiveDailyPage = clampPage(requestedDailyPage, dailyTotal, dailyPageSize);
      const dailyRows =
        initialDaily.length === 0 && dailyTotal > 0 && effectiveDailyPage !== requestedDailyPage
          ? await fetchDailyPage(dailyPageSize, (effectiveDailyPage - 1) * dailyPageSize)
          : initialDaily;

      const monthlyTotal = Number(monthlyCountRow?.total ?? 0);
      const effectiveMonthlyPage = clampPage(requestedMonthlyPage, monthlyTotal, monthlyPageSize);
      const monthlyRows =
        initialMonthly.length === 0 &&
        monthlyTotal > 0 &&
        effectiveMonthlyPage !== requestedMonthlyPage
          ? await fetchMonthlyPage(monthlyPageSize, (effectiveMonthlyPage - 1) * monthlyPageSize)
          : initialMonthly;

      return {
        activeCustomers: active?.count ?? 0,
        totalLitresSold: totals?.litres ?? zero,
        totalSales: totals?.sales ?? zero,
        averageLitresPerDay: totals?.averageLitresPerDay ?? zero,
        averageSalesPrice: totals?.averageSalesPrice ?? zero,
        daily: { rows: dailyRows, total: dailyTotal, page: effectiveDailyPage },
        monthly: { rows: monthlyRows, total: monthlyTotal, page: effectiveMonthlyPage },
      };
    },
    { ttlSeconds: 60, tags: ["statistics", `statistics-${userId}`] },
  );
}

export async function getSupplierStatisticsPage(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions,
  monthlyOpts: BreakdownPageOptions,
  userId: string,
) {
  assertUserId(userId);
  const queryText = filters.query?.trim() ?? "";
  const dailyPageSize = dailyOpts.pageSize > 0 ? dailyOpts.pageSize : DEFAULT_PAGE_SIZE;
  const monthlyPageSize = monthlyOpts.pageSize > 0 ? monthlyOpts.pageSize : DEFAULT_PAGE_SIZE;

  const cacheKey = `stats-suppliers-${userId}-${filters.range.start}-${filters.range.end}-${filters.shift}-${filters.milkType}-${queryText}-${dailyOpts.page}-${dailyOpts.sort}-${dailyOpts.direction}-${monthlyOpts.page}-${monthlyOpts.sort}-${monthlyOpts.direction}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const baseConditions = buildSupplierWhere(filters, userId);
      const purchasedWhere = and(...baseConditions);

      const activeSupplierConditions: SQL[] = [
        eq(suppliers.status, "ACTIVE"),
        eq(suppliers.userId, userId),
      ];
      if (filters.shift !== "ALL") {
        activeSupplierConditions.push(eq(suppliers.timePreference, filters.shift));
      }
      if (filters.milkType !== "ALL") {
        activeSupplierConditions.push(
          sql`EXISTS (SELECT 1 FROM supplier_subscriptions ss WHERE ss.supplier_id = ${suppliers.id} AND ss.milk_type = ${filters.milkType} AND (ss.end_date IS NULL OR ss.end_date >= ${filters.range.start}))`,
        );
      }

      const dayExpr = sql<string>`to_char(${purchases.purchaseDate}, 'YYYY-MM-DD')`;
      const monthExpr = sql<string>`to_char(date_trunc('month', ${purchases.purchaseDate}), 'YYYY-MM')`;
      const litresExpr = sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`;
      const amountExpr = sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric`;

      const dailyConditions = [...baseConditions];
      const monthlyConditions = [...baseConditions];
      if (queryText) {
        const pattern = `%${queryText}%`;
        dailyConditions.push(ilike(dayExpr, pattern));
        monthlyConditions.push(ilike(monthExpr, pattern));
      }
      const dailyWhere = and(...dailyConditions);
      const monthlyWhere = and(...monthlyConditions);

      const dailyOrder = resolveBreakdownOrder(
        dayExpr,
        litresExpr,
        amountExpr,
        dailyOpts.sort,
        dailyOpts.direction,
      );
      const monthlyOrder = resolveBreakdownOrder(
        monthExpr,
        litresExpr,
        amountExpr,
        monthlyOpts.sort,
        monthlyOpts.direction,
      );

      const fetchDailyPage = (limitVal: number, offsetVal: number) =>
        db
          .select({
            period: dayExpr,
            litres: litresExpr,
            amount: amountExpr,
          })
          .from(purchases)
          .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
          .where(dailyWhere)
          .groupBy(purchases.purchaseDate)
          .orderBy(dailyOrder, desc(dayExpr))
          .limit(limitVal)
          .offset(offsetVal);

      const fetchMonthlyPage = (limitVal: number, offsetVal: number) =>
        db
          .select({
            period: monthExpr,
            litres: litresExpr,
            amount: amountExpr,
          })
          .from(purchases)
          .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
          .where(monthlyWhere)
          .groupBy(monthExpr)
          .orderBy(monthlyOrder, desc(monthExpr))
          .limit(limitVal)
          .offset(offsetVal);

      const requestedDailyPage = dailyOpts.page > 0 ? dailyOpts.page : 1;
      const requestedMonthlyPage = monthlyOpts.page > 0 ? monthlyOpts.page : 1;

      const [[active], [totals], [dailyCountRow], initialDaily, [monthlyCountRow], initialMonthly] =
        await Promise.all([
          db.select({ count: count() }).from(suppliers).where(and(...activeSupplierConditions)),
          db
            .select({
              litres: litresExpr,
              cost: amountExpr,
              averagePrice: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}) / nullif(sum(${purchases.quantity}), 0), 0)::numeric`,
            })
            .from(purchases)
            .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
            .where(purchasedWhere),
          db
            .select({
              total: sql<number>`count(distinct ${purchases.purchaseDate})::int`,
            })
            .from(purchases)
            .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
            .where(dailyWhere),
          fetchDailyPage(dailyPageSize, (requestedDailyPage - 1) * dailyPageSize),
          db
            .select({
              total: sql<number>`count(distinct ${monthExpr})::int`,
            })
            .from(purchases)
            .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
            .where(monthlyWhere),
          fetchMonthlyPage(monthlyPageSize, (requestedMonthlyPage - 1) * monthlyPageSize),
        ]);

      const dailyTotal = Number(dailyCountRow?.total ?? 0);
      const effectiveDailyPage = clampPage(requestedDailyPage, dailyTotal, dailyPageSize);
      const dailyRows =
        initialDaily.length === 0 && dailyTotal > 0 && effectiveDailyPage !== requestedDailyPage
          ? await fetchDailyPage(dailyPageSize, (effectiveDailyPage - 1) * dailyPageSize)
          : initialDaily;

      const monthlyTotal = Number(monthlyCountRow?.total ?? 0);
      const effectiveMonthlyPage = clampPage(requestedMonthlyPage, monthlyTotal, monthlyPageSize);
      const monthlyRows =
        initialMonthly.length === 0 &&
        monthlyTotal > 0 &&
        effectiveMonthlyPage !== requestedMonthlyPage
          ? await fetchMonthlyPage(monthlyPageSize, (effectiveMonthlyPage - 1) * monthlyPageSize)
          : initialMonthly;

      return {
        activeSuppliers: active?.count ?? 0,
        totalLitresPurchased: totals?.litres ?? zero,
        totalPurchaseCost: totals?.cost ?? zero,
        averagePurchasePrice: totals?.averagePrice ?? zero,
        daily: { rows: dailyRows, total: dailyTotal, page: effectiveDailyPage },
        monthly: { rows: monthlyRows, total: monthlyTotal, page: effectiveMonthlyPage },
      };
    },
    { ttlSeconds: 60, tags: ["statistics", `statistics-${userId}`] },
  );
}

function combinedOrderClause(sort: CombinedBreakdownSort, direction: SortDirection): SQL {
  const dir = direction === "asc" ? sql.raw("ASC") : sql.raw("DESC");
  switch (sort) {
    case "purchasedLitres":
      return sql`"purchasedLitres" ${dir}, period DESC`;
    case "soldLitres":
      return sql`"soldLitres" ${dir}, period DESC`;
    case "grossProfit":
      return sql`"grossProfit" ${dir}, period DESC`;
    case "period":
    default:
      return sql`period ${dir}`;
  }
}

export async function getCombinedStatisticsPage(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions<CombinedBreakdownSort>,
  monthlyOpts: BreakdownPageOptions<CombinedBreakdownSort>,
  userId: string,
) {
  assertUserId(userId);
  const queryText = filters.query?.trim() ?? "";
  const dailyPageSize = dailyOpts.pageSize > 0 ? dailyOpts.pageSize : DEFAULT_PAGE_SIZE;
  const monthlyPageSize = monthlyOpts.pageSize > 0 ? monthlyOpts.pageSize : DEFAULT_PAGE_SIZE;

  const cacheKey = `stats-combined-${userId}-${filters.range.start}-${filters.range.end}-${filters.shift}-${filters.milkType}-${queryText}-${dailyOpts.page}-${dailyOpts.sort}-${dailyOpts.direction}-${monthlyOpts.page}-${monthlyOpts.sort}-${monthlyOpts.direction}`;

  return cachedQuery(
    cacheKey,
    async () => {
      const shiftPurchFilter =
        filters.shift !== "ALL" ? sql`AND s.time_preference = ${filters.shift}` : sql``;
      const shiftDelivFilter =
        filters.shift !== "ALL" ? sql`AND c.time_preference = ${filters.shift}` : sql``;
      const milkPurchFilter =
        filters.milkType !== "ALL" ? sql`AND p.milk_type = ${filters.milkType}` : sql``;
      const milkDelivFilter =
        filters.milkType !== "ALL" ? sql`AND d.milk_type = ${filters.milkType}` : sql``;

      const summaryQuery = db.execute(sql`
        WITH p_agg AS (
          SELECT
            COALESCE(SUM(p.quantity), 0)::numeric AS litres,
            COALESCE(SUM(p.quantity * p.unit_price), 0)::numeric AS cost
          FROM purchases p
          INNER JOIN suppliers s ON p.supplier_id = s.id
          WHERE p.status = 'PURCHASED'
            AND p.purchase_date >= ${filters.range.start}
            AND p.purchase_date <= ${filters.range.end}
            AND s.user_id = ${userId}
            ${shiftPurchFilter}
            ${milkPurchFilter}
        ),
        d_agg AS (
          SELECT
            COALESCE(SUM(d.quantity), 0)::numeric AS litres,
            COALESCE(SUM(d.quantity * d.unit_price), 0)::numeric AS revenue
          FROM deliveries d
          INNER JOIN customers c ON d.customer_id = c.id
          WHERE d.status = 'DELIVERED'
            AND d.delivery_date >= ${filters.range.start}
            AND d.delivery_date <= ${filters.range.end}
            AND c.user_id = ${userId}
            ${shiftDelivFilter}
            ${milkDelivFilter}
        )
        SELECT
          p_agg.litres::numeric AS "purchasedLitres",
          d_agg.litres::numeric AS "soldLitres",
          (p_agg.litres - d_agg.litres)::numeric AS "unsoldBookedQuantity",
          d_agg.revenue::numeric AS "salesRevenue",
          p_agg.cost::numeric AS "purchaseCost",
          (d_agg.revenue - p_agg.cost)::numeric AS "grossProfit",
          COALESCE(p_agg.cost / NULLIF(p_agg.litres, 0), 0)::numeric AS "averagePurchasePrice",
          COALESCE(d_agg.revenue / NULLIF(d_agg.litres, 0), 0)::numeric AS "averageSalesPrice"
        FROM p_agg, d_agg
      `);

      const pattern = queryText ? `%${queryText}%` : null;
      const dailyPeriodFilter = pattern ? sql`AND period ILIKE ${pattern}` : sql``;
      const monthlyPeriodFilter = pattern ? sql`AND period ILIKE ${pattern}` : sql``;

      const dailyCte = sql`
        WITH daily_p AS (
          SELECT
            to_char(p.purchase_date, 'YYYY-MM-DD') AS period,
            COALESCE(SUM(p.quantity), 0)::numeric AS purchased_litres,
            COALESCE(SUM(p.quantity * p.unit_price), 0)::numeric AS purchase_cost
          FROM purchases p
          INNER JOIN suppliers s ON p.supplier_id = s.id
          WHERE p.status = 'PURCHASED'
            AND p.purchase_date >= ${filters.range.start}
            AND p.purchase_date <= ${filters.range.end}
            AND s.user_id = ${userId}
            ${shiftPurchFilter}
            ${milkPurchFilter}
          GROUP BY p.purchase_date
        ),
        daily_d AS (
          SELECT
            to_char(d.delivery_date, 'YYYY-MM-DD') AS period,
            COALESCE(SUM(d.quantity), 0)::numeric AS sold_litres,
            COALESCE(SUM(d.quantity * d.unit_price), 0)::numeric AS sales_revenue
          FROM deliveries d
          INNER JOIN customers c ON d.customer_id = c.id
          WHERE d.status = 'DELIVERED'
            AND d.delivery_date >= ${filters.range.start}
            AND d.delivery_date <= ${filters.range.end}
            AND c.user_id = ${userId}
            ${shiftDelivFilter}
            ${milkDelivFilter}
          GROUP BY d.delivery_date
        ),
        merged AS (
          SELECT
            COALESCE(d.period, p.period) AS period,
            COALESCE(p.purchased_litres, 0)::numeric AS "purchasedLitres",
            COALESCE(d.sold_litres, 0)::numeric AS "soldLitres",
            (COALESCE(d.sales_revenue, 0) - COALESCE(p.purchase_cost, 0))::numeric AS "grossProfit"
          FROM daily_d d
          FULL OUTER JOIN daily_p p ON d.period = p.period
        )
      `;

      const monthlyCte = sql`
        WITH monthly_p AS (
          SELECT
            to_char(date_trunc('month', p.purchase_date), 'YYYY-MM') AS period,
            COALESCE(SUM(p.quantity), 0)::numeric AS purchased_litres,
            COALESCE(SUM(p.quantity * p.unit_price), 0)::numeric AS purchase_cost
          FROM purchases p
          INNER JOIN suppliers s ON p.supplier_id = s.id
          WHERE p.status = 'PURCHASED'
            AND p.purchase_date >= ${filters.range.start}
            AND p.purchase_date <= ${filters.range.end}
            AND s.user_id = ${userId}
            ${shiftPurchFilter}
            ${milkPurchFilter}
          GROUP BY date_trunc('month', p.purchase_date)
        ),
        monthly_d AS (
          SELECT
            to_char(date_trunc('month', d.delivery_date), 'YYYY-MM') AS period,
            COALESCE(SUM(d.quantity), 0)::numeric AS sold_litres,
            COALESCE(SUM(d.quantity * d.unit_price), 0)::numeric AS sales_revenue
          FROM deliveries d
          INNER JOIN customers c ON d.customer_id = c.id
          WHERE d.status = 'DELIVERED'
            AND d.delivery_date >= ${filters.range.start}
            AND d.delivery_date <= ${filters.range.end}
            AND c.user_id = ${userId}
            ${shiftDelivFilter}
            ${milkDelivFilter}
          GROUP BY date_trunc('month', d.delivery_date)
        ),
        merged AS (
          SELECT
            COALESCE(d.period, p.period) AS period,
            COALESCE(p.purchased_litres, 0)::numeric AS "purchasedLitres",
            COALESCE(d.sold_litres, 0)::numeric AS "soldLitres",
            (COALESCE(d.sales_revenue, 0) - COALESCE(p.purchase_cost, 0))::numeric AS "grossProfit"
          FROM monthly_d d
          FULL OUTER JOIN monthly_p p ON d.period = p.period
        )
      `;

      const dailyOrder = combinedOrderClause(dailyOpts.sort, dailyOpts.direction);
      const monthlyOrder = combinedOrderClause(monthlyOpts.sort, monthlyOpts.direction);

      const fetchDaily = (limitVal: number, offsetVal: number) =>
        db.execute(sql`
          ${dailyCte}
          SELECT period, "purchasedLitres"::text, "soldLitres"::text, "grossProfit"::text
          FROM merged
          WHERE true ${dailyPeriodFilter}
          ORDER BY ${dailyOrder}
          LIMIT ${limitVal} OFFSET ${offsetVal}
        `);

      const fetchMonthly = (limitVal: number, offsetVal: number) =>
        db.execute(sql`
          ${monthlyCte}
          SELECT period, "purchasedLitres"::text, "soldLitres"::text, "grossProfit"::text
          FROM merged
          WHERE true ${monthlyPeriodFilter}
          ORDER BY ${monthlyOrder}
          LIMIT ${limitVal} OFFSET ${offsetVal}
        `);

      const requestedDailyPage = dailyOpts.page > 0 ? dailyOpts.page : 1;
      const requestedMonthlyPage = monthlyOpts.page > 0 ? monthlyOpts.page : 1;

      const [summaryRes, dailyCountRes, dailyRes, monthlyCountRes, monthlyRes] = await Promise.all([
        summaryQuery,
        db.execute(sql`
          ${dailyCte}
          SELECT COUNT(*)::int AS total FROM merged WHERE true ${dailyPeriodFilter}
        `),
        fetchDaily(dailyPageSize, (requestedDailyPage - 1) * dailyPageSize),
        db.execute(sql`
          ${monthlyCte}
          SELECT COUNT(*)::int AS total FROM merged WHERE true ${monthlyPeriodFilter}
        `),
        fetchMonthly(monthlyPageSize, (requestedMonthlyPage - 1) * monthlyPageSize),
      ]);

      const dailyTotal = Number((dailyCountRes.rows[0] as { total?: number } | undefined)?.total ?? 0);
      const effectiveDailyPage = clampPage(requestedDailyPage, dailyTotal, dailyPageSize);
      const finalDailyRes =
        dailyRes.rows.length === 0 && dailyTotal > 0 && effectiveDailyPage !== requestedDailyPage
          ? await fetchDaily(dailyPageSize, (effectiveDailyPage - 1) * dailyPageSize)
          : dailyRes;

      const monthlyTotal = Number(
        (monthlyCountRes.rows[0] as { total?: number } | undefined)?.total ?? 0,
      );
      const effectiveMonthlyPage = clampPage(requestedMonthlyPage, monthlyTotal, monthlyPageSize);
      const finalMonthlyRes =
        monthlyRes.rows.length === 0 &&
        monthlyTotal > 0 &&
        effectiveMonthlyPage !== requestedMonthlyPage
          ? await fetchMonthly(monthlyPageSize, (effectiveMonthlyPage - 1) * monthlyPageSize)
          : monthlyRes;

      const empty = {
        purchasedLitres: zero,
        soldLitres: zero,
        unsoldBookedQuantity: zero,
        salesRevenue: zero,
        purchaseCost: zero,
        grossProfit: zero,
        averagePurchasePrice: zero,
        averageSalesPrice: zero,
      };
      const summary = (summaryRes.rows[0] as typeof empty | undefined) ?? empty;

      return {
        ...summary,
        daily: {
          rows: finalDailyRes.rows as CombinedBreakdownRow[],
          total: dailyTotal,
          page: effectiveDailyPage,
        },
        monthly: {
          rows: finalMonthlyRes.rows as CombinedBreakdownRow[],
          total: monthlyTotal,
          page: effectiveMonthlyPage,
        },
      };
    },
    { ttlSeconds: 60, tags: ["statistics", `statistics-${userId}`] },
  );
}
