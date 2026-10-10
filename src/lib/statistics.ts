import { and, asc, count, eq, gte, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { suppliers } from "@/db/schema/suppliers";

import { inclusiveDayCount, type StatisticsRange } from "./statistics-utils";

const zero = "0";

export async function getCustomerStatistics(range: StatisticsRange) {
  const delivered = and(eq(deliveries.status, "DELIVERED"), gte(deliveries.deliveryDate, range.start), lte(deliveries.deliveryDate, range.end));
  const day = sql<string>`to_char(${deliveries.deliveryDate}, 'YYYY-MM-DD')`;
  const month = sql<string>`to_char(date_trunc('month', ${deliveries.deliveryDate}), 'YYYY-MM')`;
  const days = inclusiveDayCount(range.start, range.end);
  const [[active], [totals], daily, monthly, topCustomers] = await Promise.all([
    db.select({ count: count() }).from(customers).where(eq(customers.status, "ACTIVE")),
    db.select({
      litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`,
      sales: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`,
      averageLitresPerDay: sql<string>`coalesce(sum(${deliveries.quantity}) / ${days}, 0)::numeric`,
      averageSalesPrice: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}) / nullif(sum(${deliveries.quantity}), 0), 0)::numeric`,
    }).from(deliveries).where(delivered),
    db.select({ period: day, litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`, amount: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric` }).from(deliveries).where(delivered).groupBy(deliveries.deliveryDate).orderBy(asc(deliveries.deliveryDate)),
    db.select({ period: month, litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`, amount: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric` }).from(deliveries).where(delivered).groupBy(month).orderBy(asc(month)),
    db.select({
      name: customers.name,
      litres: sql<string>`coalesce(sum(${deliveries.quantity}), 0)::numeric`,
      amount: sql<string>`coalesce(sum(${deliveries.quantity} * ${deliveries.unitPrice}), 0)::numeric`,
    }).from(deliveries).innerJoin(customers, eq(deliveries.customerId, customers.id)).where(delivered).groupBy(customers.id, customers.name).orderBy(sql`sum(${deliveries.quantity} * ${deliveries.unitPrice}) desc`).limit(5),
  ]);
  return {
    activeCustomers: active?.count ?? 0,
    totalLitresSold: totals?.litres ?? zero,
    totalSales: totals?.sales ?? zero,
    averageLitresPerDay: totals?.averageLitresPerDay ?? zero,
    averageSalesPrice: totals?.averageSalesPrice ?? zero,
    daily,
    monthly,
    topCustomers,
  };
}

export async function getSupplierStatistics(range: StatisticsRange) {
  const purchased = and(eq(purchases.status, "PURCHASED"), gte(purchases.purchaseDate, range.start), lte(purchases.purchaseDate, range.end));
  const day = sql<string>`to_char(${purchases.purchaseDate}, 'YYYY-MM-DD')`;
  const month = sql<string>`to_char(date_trunc('month', ${purchases.purchaseDate}), 'YYYY-MM')`;
  const [[active], [totals], daily, monthly] = await Promise.all([
    db.select({ count: count() }).from(suppliers).where(eq(suppliers.status, "ACTIVE")),
    db.select({ litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`, cost: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric`, averagePrice: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}) / nullif(sum(${purchases.quantity}), 0), 0)::numeric` }).from(purchases).where(purchased),
    db.select({ period: day, litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`, amount: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric` }).from(purchases).where(purchased).groupBy(purchases.purchaseDate).orderBy(asc(purchases.purchaseDate)),
    db.select({ period: month, litres: sql<string>`coalesce(sum(${purchases.quantity}), 0)::numeric`, amount: sql<string>`coalesce(sum(${purchases.quantity} * ${purchases.unitPrice}), 0)::numeric` }).from(purchases).where(purchased).groupBy(month).orderBy(asc(month)),
  ]);
  return { activeSuppliers: active?.count ?? 0, totalLitresPurchased: totals?.litres ?? zero, totalPurchaseCost: totals?.cost ?? zero, averagePurchasePrice: totals?.averagePrice ?? zero, daily, monthly };
}

export async function getCombinedStatistics(range: StatisticsRange) {
  const result = await db.execute(sql`
    SELECT
      COALESCE((SELECT SUM(quantity) FROM purchases WHERE status = 'PURCHASED' AND purchase_date >= ${range.start} AND purchase_date <= ${range.end}), 0)::numeric AS "purchasedLitres",
      COALESCE((SELECT SUM(quantity) FROM deliveries WHERE status = 'DELIVERED' AND delivery_date >= ${range.start} AND delivery_date <= ${range.end}), 0)::numeric AS "soldLitres",
      COALESCE((SELECT SUM(quantity) FROM purchases WHERE status = 'PURCHASED' AND purchase_date >= ${range.start} AND purchase_date <= ${range.end}), 0)::numeric - COALESCE((SELECT SUM(quantity) FROM deliveries WHERE status = 'DELIVERED' AND delivery_date >= ${range.start} AND delivery_date <= ${range.end}), 0)::numeric AS "unsoldBookedQuantity",
      COALESCE((SELECT SUM(quantity * unit_price) FROM deliveries WHERE status = 'DELIVERED' AND delivery_date >= ${range.start} AND delivery_date <= ${range.end}), 0)::numeric AS "salesRevenue",
      COALESCE((SELECT SUM(quantity * unit_price) FROM purchases WHERE status = 'PURCHASED' AND purchase_date >= ${range.start} AND purchase_date <= ${range.end}), 0)::numeric AS "purchaseCost",
      COALESCE((SELECT SUM(quantity * unit_price) FROM deliveries WHERE status = 'DELIVERED' AND delivery_date >= ${range.start} AND delivery_date <= ${range.end}), 0)::numeric - COALESCE((SELECT SUM(quantity * unit_price) FROM purchases WHERE status = 'PURCHASED' AND purchase_date >= ${range.start} AND purchase_date <= ${range.end}), 0)::numeric AS "grossProfit",
      COALESCE((SELECT SUM(quantity * unit_price) / NULLIF(SUM(quantity), 0) FROM purchases WHERE status = 'PURCHASED' AND purchase_date >= ${range.start} AND purchase_date <= ${range.end}), 0)::numeric AS "averagePurchasePrice",
      COALESCE((SELECT SUM(quantity * unit_price) / NULLIF(SUM(quantity), 0) FROM deliveries WHERE status = 'DELIVERED' AND delivery_date >= ${range.start} AND delivery_date <= ${range.end}), 0)::numeric AS "averageSalesPrice"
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

export async function getStatistics(range: StatisticsRange) {
  const [customers, suppliers, combined] = await Promise.all([getCustomerStatistics(range), getSupplierStatistics(range), getCombinedStatistics(range)]);
  return { customers, suppliers, combined };
}
