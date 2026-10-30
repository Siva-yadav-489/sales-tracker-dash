import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { suppliers } from "@/db/schema/suppliers";
import { customerSubscriptions, supplierSubscriptions } from "@/db/schema/subscriptions";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { customerInvoices, supplierInvoices } from "@/db/schema/invoices";
import { getSession } from "@/lib/require-session";

/** Escape a CSV cell value: wrap in quotes if it contains comma, newline, or quote. */
function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells: (string | number | null | undefined)[]): string {
  return cells.map(csvCell).join(",");
}

function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [csvRow(headers), ...rows.map(csvRow)];
  return lines.join("\r\n");
}

export async function GET() {
  // Auth check — redirect to login if not signed in
  const session = await getSession();
  if (!session) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const userId = session.user.id;

  // Fetch all tables in parallel scoped to the signed-in user
  const [
    allCustomers,
    allSuppliers,
    allCustomerSubs,
    allSupplierSubs,
    allDeliveries,
    allPurchases,
    allCustomerInvoices,
    allSupplierInvoices,
  ] = await Promise.all([
    db.select().from(customers).where(eq(customers.userId, userId)).orderBy(asc(customers.name)),
    db.select().from(suppliers).where(eq(suppliers.userId, userId)).orderBy(asc(suppliers.name)),
    db
      .select({
        id: customerSubscriptions.id,
        customerId: customerSubscriptions.customerId,
        startDate: customerSubscriptions.startDate,
        endDate: customerSubscriptions.endDate,
        costPerLitre: customerSubscriptions.costPerLitre,
        defaultQuantity: customerSubscriptions.defaultQuantity,
        createdAt: customerSubscriptions.createdAt,
      })
      .from(customerSubscriptions)
      .innerJoin(customers, eq(customerSubscriptions.customerId, customers.id))
      .where(eq(customers.userId, userId))
      .orderBy(asc(customerSubscriptions.startDate)),
    db
      .select({
        id: supplierSubscriptions.id,
        supplierId: supplierSubscriptions.supplierId,
        milkType: supplierSubscriptions.milkType,
        startDate: supplierSubscriptions.startDate,
        endDate: supplierSubscriptions.endDate,
        costPerLitre: supplierSubscriptions.costPerLitre,
        defaultQuantity: supplierSubscriptions.defaultQuantity,
        createdAt: supplierSubscriptions.createdAt,
      })
      .from(supplierSubscriptions)
      .innerJoin(suppliers, eq(supplierSubscriptions.supplierId, suppliers.id))
      .where(eq(suppliers.userId, userId))
      .orderBy(asc(supplierSubscriptions.startDate)),
    db
      .select({
        id: deliveries.id,
        customerId: deliveries.customerId,
        subscriptionId: deliveries.subscriptionId,
        deliveryDate: deliveries.deliveryDate,
        milkType: deliveries.milkType,
        quantity: deliveries.quantity,
        unitPrice: deliveries.unitPrice,
        status: deliveries.status,
        createdAt: deliveries.createdAt,
      })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(eq(customers.userId, userId))
      .orderBy(asc(deliveries.deliveryDate)),
    db
      .select({
        id: purchases.id,
        supplierId: purchases.supplierId,
        subscriptionId: purchases.subscriptionId,
        purchaseDate: purchases.purchaseDate,
        milkType: purchases.milkType,
        quantity: purchases.quantity,
        unitPrice: purchases.unitPrice,
        status: purchases.status,
        createdAt: purchases.createdAt,
      })
      .from(purchases)
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(eq(suppliers.userId, userId))
      .orderBy(asc(purchases.purchaseDate)),
    db
      .select()
      .from(customerInvoices)
      .where(eq(customerInvoices.userId, userId))
      .orderBy(asc(customerInvoices.billingPeriodStart)),
    db
      .select()
      .from(supplierInvoices)
      .where(eq(supplierInvoices.userId, userId))
      .orderBy(asc(supplierInvoices.billingPeriodStart)),
  ]);

  const sections: string[] = [];

  // ── CUSTOMERS ─────────────────────────────────────────────────────────────
  sections.push("=== CUSTOMERS ===");
  sections.push(
    buildCsv(
      ["id", "name", "phone", "email", "address", "milk_type", "time_preference", "status", "created_at"],
      allCustomers.map((c) => [
        c.id, c.name, c.phone, c.email, c.address,
        c.milkType, c.timePreference, c.status,
        c.createdAt.toISOString(),
      ]),
    ),
  );

  // ── SUPPLIERS ─────────────────────────────────────────────────────────────
  sections.push("\r\n=== SUPPLIERS ===");
  sections.push(
    buildCsv(
      ["id", "name", "phone", "email", "address", "time_preference", "status", "created_at"],
      allSuppliers.map((s) => [
        s.id, s.name, s.phone, s.email, s.address,
        s.timePreference, s.status,
        s.createdAt.toISOString(),
      ]),
    ),
  );

  // ── CUSTOMER SUBSCRIPTIONS ────────────────────────────────────────────────
  sections.push("\r\n=== CUSTOMER SUBSCRIPTIONS ===");
  sections.push(
    buildCsv(
      ["id", "customer_id", "start_date", "end_date", "cost_per_litre", "default_quantity_litres", "created_at"],
      allCustomerSubs.map((s) => [
        s.id, s.customerId, s.startDate, s.endDate,
        s.costPerLitre, s.defaultQuantity,
        s.createdAt.toISOString(),
      ]),
    ),
  );

  // ── SUPPLIER SUBSCRIPTIONS ────────────────────────────────────────────────
  sections.push("\r\n=== SUPPLIER SUBSCRIPTIONS ===");
  sections.push(
    buildCsv(
      ["id", "supplier_id", "milk_type", "start_date", "end_date", "cost_per_litre", "default_quantity_litres", "created_at"],
      allSupplierSubs.map((s) => [
        s.id, s.supplierId, s.milkType, s.startDate, s.endDate,
        s.costPerLitre, s.defaultQuantity,
        s.createdAt.toISOString(),
      ]),
    ),
  );

  // ── DELIVERIES ────────────────────────────────────────────────────────────
  sections.push("\r\n=== DELIVERIES ===");
  sections.push(
    buildCsv(
      ["id", "customer_id", "subscription_id", "delivery_date", "milk_type", "quantity_litres", "unit_price", "status", "created_at"],
      allDeliveries.map((d) => [
        d.id, d.customerId, d.subscriptionId,
        d.deliveryDate, d.milkType, d.quantity, d.unitPrice,
        d.status, d.createdAt.toISOString(),
      ]),
    ),
  );

  // ── PURCHASES ─────────────────────────────────────────────────────────────
  sections.push("\r\n=== PURCHASES ===");
  sections.push(
    buildCsv(
      ["id", "supplier_id", "subscription_id", "purchase_date", "milk_type", "quantity_litres", "unit_price", "status", "created_at"],
      allPurchases.map((p) => [
        p.id, p.supplierId, p.subscriptionId,
        p.purchaseDate, p.milkType, p.quantity, p.unitPrice,
        p.status, p.createdAt.toISOString(),
      ]),
    ),
  );

  // ── CUSTOMER INVOICES ─────────────────────────────────────────────────────
  sections.push("\r\n=== CUSTOMER INVOICES ===");
  sections.push(
    buildCsv(
      ["id", "customer_id", "billing_period_start", "billing_period_end", "service_period_start", "service_period_end", "billable_days", "amount", "is_prorated", "status", "due_date", "paid_at"],
      allCustomerInvoices.map((inv) => [
        inv.id, inv.customerId,
        inv.billingPeriodStart, inv.billingPeriodEnd,
        inv.servicePeriodStart, inv.servicePeriodEnd,
        inv.billableDays, inv.amount, inv.isProrated ? "yes" : "no",
        inv.status, inv.dueDate,
        inv.paidAt ? inv.paidAt.toISOString() : "",
      ]),
    ),
  );

  // ── SUPPLIER INVOICES ─────────────────────────────────────────────────────
  sections.push("\r\n=== SUPPLIER INVOICES ===");
  sections.push(
    buildCsv(
      ["id", "supplier_id", "billing_period_start", "billing_period_end", "service_period_start", "service_period_end", "billable_days", "amount", "is_prorated", "status", "due_date", "paid_at"],
      allSupplierInvoices.map((inv) => [
        inv.id, inv.supplierId,
        inv.billingPeriodStart, inv.billingPeriodEnd,
        inv.servicePeriodStart, inv.servicePeriodEnd,
        inv.billableDays, inv.amount, inv.isProrated ? "yes" : "no",
        inv.status, inv.dueDate,
        inv.paidAt ? inv.paidAt.toISOString() : "",
      ]),
    ),
  );

  const exportedAt = new Date().toISOString();
  const body = `# MilkKaatha Data Export\r\n# Exported at: ${exportedAt}\r\n# Customers: ${allCustomers.length} | Suppliers: ${allSuppliers.length} | Deliveries: ${allDeliveries.length} | Purchases: ${allPurchases.length}\r\n\r\n${sections.join("\r\n")}`;

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `milkkaatha-export-${dateTag}.csv`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      // No caching — always fresh export
      "Cache-Control": "no-store",
    },
  });
}

