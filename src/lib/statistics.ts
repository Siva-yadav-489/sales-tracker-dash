import { and, asc, count, eq, gte, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { suppliers } from "@/db/schema/suppliers";

import { inclusiveDayCount, type StatisticsRange } from "./statistics-utils";
import { cachedQuery } from "./cache";

const zero = "0";

function assertUserId(userId?: string): asserts userId is string {
  if (!userId || typeof userId !== "string") {
    throw new Error("Tenant isolation violation: userId is required.");
  }
}

export async function getCustomerStatistics(range: StatisticsRange, userId: string) {
  assertUserId(userId);
  const delivered = and(
    eq(deliveries.status, "DELIVERED"),
    gte(deliveries.deliveryDate, range.start),
    lte(deliveries.deliveryDate, range.end),
    eq(customers.userId, userId),
  );
  const day = sql<string>`to_char(${deliveries.deliveryDate}, 'YYYY-MM-DD')`;
  const month = sql<string>`to_char(date_trunc('month', ${deliveries.deliveryDate}), 'YYYY-MM')`;
  const days = inclusiveDayCount(range.start, range.end);
  const [[active], [totals], daily, monthly] = await Promise.all([
    db
      .select({ count: count() })
      .from(customers)
      .where(and(eq(customers.status, "ACTIVE"), eq(customers.userId, userId))),
    db
      .select({
        litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`,
        sales: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`,
        averageLitresPerDay: sql<string>`coalesce(sum(${deliveries.quantity}) / ${days}, 0)::numeric`,
        averageSalesPrice: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}) / nullif(sum(${deliveries.quantity}), 0), 0)::numeric`,
      })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(delivered),
    db
      .select({
        period: day,
        litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`,
        amount: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`,
      })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(delivered)
      .groupBy(deliveries.deliveryDate)
      .orderBy(asc(deliveries.deliveryDate)),
    db
      .select({
        period: month,
        litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`,
        amount: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`,
      })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(delivered)
      .groupBy(month)
      .orderBy(asc(month)),
  ]);
  return {
    activeCustomers: active?.count ?? 0,
    totalLitresSold: totals?.litres ?? zero,
    totalSales: totals?.sales ?? zero,
    averageLitresPerDay: totals?.averageLitresPerDay ?? zero,
    averageSalesPrice: totals?.averageSalesPrice ?? zero,
    daily,
    monthly,
  };
}

export async function getSupplierStatistics(range: StatisticsRange, userId: string) {
  assertUserId(userId);
  const purchased = and(
    eq(purchases.status, "PURCHASED"),
    gte(purchases.purchaseDate, range.start),
    lte(purchases.purchaseDate, range.end),
    eq(suppliers.userId, userId),
  );
  const day = sql<string>`to_char(${purchases.purchaseDate}, 'YYYY-MM-DD')`;
  const month = sql<string>`to_char(date_trunc('month', ${purchases.purchaseDate}), 'YYYY-MM')`;
  const [[active], [totals], daily, monthly] = await Promise.all([
    db
      .select({ count: count() })
      .from(suppliers)
      .where(and(eq(suppliers.status, "ACTIVE"), eq(suppliers.userId, userId))),
    db
      .select({
        litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`,
        cost: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric`,
        averagePrice: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}) / nullif(sum(${purchases.quantity}), 0), 0)::numeric`,
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(purchased),
    db
      .select({
        period: day,
        litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`,
        amount: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric`,
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(purchased)
      .groupBy(purchases.purchaseDate)
      .orderBy(asc(purchases.purchaseDate)),
    db
      .select({
        period: month,
        litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`,
        amount: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric`,
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(purchased)
      .groupBy(month)
      .orderBy(asc(month)),
  ]);
  return {
    activeSuppliers: active?.count ?? 0,
    totalLitresPurchased: totals?.litres ?? zero,
    totalPurchaseCost: totals?.cost ?? zero,
    averagePurchasePrice: totals?.averagePrice ?? zero,
    daily,
    monthly,
  };
}

export async function getCombinedStatistics(range: StatisticsRange, userId: string) {
  assertUserId(userId);
  const userPurchasesFilter = sql`AND s.user_id = ${userId}`;
  const userDeliveriesFilter = sql`AND c.user_id = ${userId}`;

  const result = await db.execute(sql`
    SELECT
      COALESCE((SELECT SUM(p.quantity) FROM purchases p INNER JOIN suppliers s ON p.supplier_id = s.id WHERE p.status = 'PURCHASED' AND p.purchase_date >= ${range.start} AND p.purchase_date <= ${range.end} ${userPurchasesFilter}), 0)::numeric AS "purchasedLitres",
      COALESCE((SELECT SUM(d.quantity) FROM deliveries d INNER JOIN customers c ON d.customer_id = c.id WHERE d.status = 'DELIVERED' AND d.delivery_date >= ${range.start} AND d.delivery_date <= ${range.end} ${userDeliveriesFilter}), 0)::numeric AS "soldLitres",
      COALESCE((SELECT SUM(p.quantity) FROM purchases p INNER JOIN suppliers s ON p.supplier_id = s.id WHERE p.status = 'PURCHASED' AND p.purchase_date >= ${range.start} AND p.purchase_date <= ${range.end} ${userPurchasesFilter}), 0)::numeric - COALESCE((SELECT SUM(d.quantity) FROM deliveries d INNER JOIN customers c ON d.customer_id = c.id WHERE d.status = 'DELIVERED' AND d.delivery_date >= ${range.start} AND d.delivery_date <= ${range.end} ${userDeliveriesFilter}), 0)::numeric AS "unsoldBookedQuantity",
      COALESCE((SELECT SUM(d.quantity * d.unit_price) FROM deliveries d INNER JOIN customers c ON d.customer_id = c.id WHERE d.status = 'DELIVERED' AND d.delivery_date >= ${range.start} AND d.delivery_date <= ${range.end} ${userDeliveriesFilter}), 0)::numeric AS "salesRevenue",
      COALESCE((SELECT SUM(p.quantity * p.unit_price) FROM purchases p INNER JOIN suppliers s ON p.supplier_id = s.id WHERE p.status = 'PURCHASED' AND p.purchase_date >= ${range.start} AND p.purchase_date <= ${range.end} ${userPurchasesFilter}), 0)::numeric AS "purchaseCost",
      COALESCE((SELECT SUM(d.quantity * d.unit_price) FROM deliveries d INNER JOIN customers c ON d.customer_id = c.id WHERE d.status = 'DELIVERED' AND d.delivery_date >= ${range.start} AND d.delivery_date <= ${range.end} ${userDeliveriesFilter}), 0)::numeric - COALESCE((SELECT SUM(p.quantity * p.unit_price) FROM purchases p INNER JOIN suppliers s ON p.supplier_id = s.id WHERE p.status = 'PURCHASED' AND p.purchase_date >= ${range.start} AND p.purchase_date <= ${range.end} ${userPurchasesFilter}), 0)::numeric AS "grossProfit",
      COALESCE((SELECT SUM(p.quantity * p.unit_price) / NULLIF(SUM(p.quantity), 0) FROM purchases p INNER JOIN suppliers s ON p.supplier_id = s.id WHERE p.status = 'PURCHASED' AND p.purchase_date >= ${range.start} AND p.purchase_date <= ${range.end} ${userPurchasesFilter}), 0)::numeric AS "averagePurchasePrice",
      COALESCE((SELECT SUM(d.quantity * d.unit_price) / NULLIF(SUM(d.quantity), 0) FROM deliveries d INNER JOIN customers c ON d.customer_id = c.id WHERE d.status = 'DELIVERED' AND d.delivery_date >= ${range.start} AND d.delivery_date <= ${range.end} ${userDeliveriesFilter}), 0)::numeric AS "averageSalesPrice"
  `);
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

  return (result.rows[0] as typeof empty | undefined) ?? empty;
}

export async function getStatistics(range: StatisticsRange, userId: string) {
  assertUserId(userId);
  return cachedQuery(
    `statistics-${userId}-${range.start}-${range.end}`,
    async () => {
      const [customers, suppliers, combined] = await Promise.all([
        getCustomerStatistics(range, userId),
        getSupplierStatistics(range, userId),
        getCombinedStatistics(range, userId),
      ]);
      return { customers, suppliers, combined };
    },
    { ttlSeconds: 60, tags: ["statistics", `statistics-${userId}`] }
  );
}
