import { and, asc, count, eq, gte, isNotNull, lte, max, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { customerInvoiceItems, customerInvoices, supplierInvoiceItems, supplierInvoices } from "@/db/schema/invoices";
import { suppliers } from "@/db/schema/suppliers";
import { customerSubscriptions, supplierSubscriptions } from "@/db/schema/subscriptions";

import { billingPeriod, indiaBusinessDate, mayGeneratePeriod, type BillingPeriod } from "./billing-utils";
import { cachedQuery } from "./cache";

type InvoiceKind = "customer" | "supplier";

async function customerServiceEnd(customerId: string, period: BillingPeriod, status: "ACTIVE" | "INACTIVE") {
  if (status === "ACTIVE") return period.end;
  const [result] = await db
    .select({ end: max(customerSubscriptions.endDate) })
    .from(customerSubscriptions)
    .where(
      and(
        eq(customerSubscriptions.customerId, customerId),
        isNotNull(customerSubscriptions.endDate),
        gte(customerSubscriptions.endDate, period.start),
        lte(customerSubscriptions.endDate, period.end),
      ),
    );
  if (result?.end) return result.end;

  const [deliveryResult] = await db
    .select({ end: max(deliveries.deliveryDate) })
    .from(deliveries)
    .where(
      and(
        eq(deliveries.customerId, customerId),
        gte(deliveries.deliveryDate, period.start),
        lte(deliveries.deliveryDate, period.end),
      ),
    );
  return deliveryResult?.end ?? period.end;
}

async function supplierServiceEnd(supplierId: string, period: BillingPeriod, status: "ACTIVE" | "INACTIVE") {
  if (status === "ACTIVE") return period.end;
  const [result] = await db
    .select({ end: max(supplierSubscriptions.endDate) })
    .from(supplierSubscriptions)
    .where(
      and(
        eq(supplierSubscriptions.supplierId, supplierId),
        isNotNull(supplierSubscriptions.endDate),
        gte(supplierSubscriptions.endDate, period.start),
        lte(supplierSubscriptions.endDate, period.end),
      ),
    );
  if (result?.end) return result.end;

  const [purchaseResult] = await db
    .select({ end: max(purchases.purchaseDate) })
    .from(purchases)
    .where(
      and(
        eq(purchases.supplierId, supplierId),
        gte(purchases.purchaseDate, period.start),
        lte(purchases.purchaseDate, period.end),
      ),
    );
  return purchaseResult?.end ?? period.end;
}

async function createCustomerInvoice(
  customerId: string,
  status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  const serviceEnd = await customerServiceEnd(customerId, period, status);
  if (!mayGeneratePeriod(period, serviceEnd)) return false;
  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(customerInvoices)
      .values({
        customerId,
        userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        servicePeriodStart: period.start,
        servicePeriodEnd: serviceEnd,
        billableDays: 0,
        amount: "0",
        isProrated: serviceEnd < period.end,
      })
      .onConflictDoNothing({ target: [customerInvoices.customerId, customerInvoices.billingPeriodStart, customerInvoices.billingPeriodEnd] })
      .returning({ id: customerInvoices.id });
    if (!invoice) return false;
    const lines = await tx.select({ deliveryId: deliveries.id, serviceDate: deliveries.deliveryDate, quantity: deliveries.quantity, unitPrice: deliveries.unitPrice, amount: sql<string>`(${deliveries.quantity} * ${deliveries.unitPrice})::numeric` }).from(deliveries).where(and(eq(deliveries.customerId, customerId), eq(deliveries.status, "DELIVERED"), gte(deliveries.deliveryDate, period.start), lte(deliveries.deliveryDate, serviceEnd))).orderBy(asc(deliveries.deliveryDate));
    if (lines.length) await tx.insert(customerInvoiceItems).values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
    const [totals] = await tx.select({ amount: sql<string>`coalesce(sum(${customerInvoiceItems.amount}), 0)::numeric`, billableDays: count() }).from(customerInvoiceItems).where(eq(customerInvoiceItems.invoiceId, invoice.id));
    await tx.update(customerInvoices).set({ amount: totals?.amount ?? "0", billableDays: totals?.billableDays ?? 0 }).where(eq(customerInvoices.id, invoice.id));
    return true;
  });
}

async function createSupplierInvoice(
  supplierId: string,
  status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  const serviceEnd = await supplierServiceEnd(supplierId, period, status);
  if (!mayGeneratePeriod(period, serviceEnd)) return false;
  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(supplierInvoices)
      .values({
        supplierId,
        userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        servicePeriodStart: period.start,
        servicePeriodEnd: serviceEnd,
        billableDays: 0,
        amount: "0",
        isProrated: serviceEnd < period.end,
      })
      .onConflictDoNothing({ target: [supplierInvoices.supplierId, supplierInvoices.billingPeriodStart, supplierInvoices.billingPeriodEnd] })
      .returning({ id: supplierInvoices.id });
    if (!invoice) return false;
    const lines = await tx.select({ purchaseId: purchases.id, serviceDate: purchases.purchaseDate, quantity: purchases.quantity, unitPrice: purchases.unitPrice, amount: sql<string>`(${purchases.quantity} * ${purchases.unitPrice})::numeric` }).from(purchases).where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "PURCHASED"), gte(purchases.purchaseDate, period.start), lte(purchases.purchaseDate, serviceEnd))).orderBy(asc(purchases.purchaseDate));
    if (lines.length) await tx.insert(supplierInvoiceItems).values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
    const [totals] = await tx.select({ amount: sql<string>`coalesce(sum(${supplierInvoiceItems.amount}), 0)::numeric`, billableDays: count(), cowAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'COW' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric`, buffaloAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'BUFFALO' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric` }).from(supplierInvoiceItems).innerJoin(purchases, eq(supplierInvoiceItems.purchaseId, purchases.id)).where(eq(supplierInvoiceItems.invoiceId, invoice.id));
    await tx.update(supplierInvoices).set({ amount: totals?.amount ?? "0", cowAmount: totals?.cowAmount ?? "0", buffaloAmount: totals?.buffaloAmount ?? "0", billableDays: totals?.billableDays ?? 0 }).where(eq(supplierInvoices.id, invoice.id));
    return true;
  });
}

export async function generateInvoices(kind: InvoiceKind, year: number, month: number, userId?: string) {
  const period = billingPeriod(year, month);
  if (kind === "customer") {
    const candidates = await db
      .selectDistinct({ id: customers.id, status: customers.status, userId: customers.userId })
      .from(deliveries)
      .innerJoin(customers, eq(deliveries.customerId, customers.id))
      .where(
        and(
          gte(deliveries.deliveryDate, period.start),
          lte(deliveries.deliveryDate, period.end),
          userId ? eq(customers.userId, userId) : undefined,
        ),
      );
    let created = 0;
    for (const candidate of candidates) {
      if (await createCustomerInvoice(candidate.id, candidate.status, period, candidate.userId)) created += 1;
    }
    return created;
  }
  const candidates = await db
    .selectDistinct({ id: suppliers.id, status: suppliers.status, userId: suppliers.userId })
    .from(purchases)
    .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
    .where(
      and(
        gte(purchases.purchaseDate, period.start),
        lte(purchases.purchaseDate, period.end),
        userId ? eq(suppliers.userId, userId) : undefined,
      ),
    );
  let created = 0;
  for (const candidate of candidates) {
    if (await createSupplierInvoice(candidate.id, candidate.status, period, candidate.userId)) created += 1;
  }
  return created;
}

export async function generateSettlementInvoice(
  kind: InvoiceKind,
  partyId: string,
  asOfDate: string = indiaBusinessDate(),
  userId?: string,
): Promise<{ invoiceId: string; created: boolean }> {
  const [yearStr, monthStr] = asOfDate.split("-");
  const period = billingPeriod(Number(yearStr), Number(monthStr));

  if (kind === "customer") {
    const [customer] = await db
      .select({ userId: customers.userId })
      .from(customers)
      .where(and(eq(customers.id, partyId), userId ? eq(customers.userId, userId) : undefined))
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
          userId ? eq(customerInvoices.userId, userId) : undefined,
        ),
      )
      .limit(1);

    if (existing) {
      return { invoiceId: existing.id, created: false };
    }

    const serviceEnd = asOfDate < period.end ? asOfDate : period.end;

    return db.transaction(async (tx) => {
      const [invoice] = await tx
        .insert(customerInvoices)
        .values({
          customerId: partyId,
          userId: customer.userId,
          billingPeriodStart: period.start,
          billingPeriodEnd: period.end,
          servicePeriodStart: period.start,
          servicePeriodEnd: serviceEnd,
          billableDays: 0,
          amount: "0",
          isProrated: serviceEnd < period.end,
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
        const [existingAfterConflict] = await tx
          .select({ id: customerInvoices.id })
          .from(customerInvoices)
          .where(
            and(
              eq(customerInvoices.customerId, partyId),
              eq(customerInvoices.billingPeriodStart, period.start),
              eq(customerInvoices.billingPeriodEnd, period.end),
            ),
          )
          .limit(1);
        return { invoiceId: existingAfterConflict!.id, created: false };
      }

      const lines = await tx
        .select({
          deliveryId: deliveries.id,
          serviceDate: deliveries.deliveryDate,
          quantity: deliveries.quantity,
          unitPrice: deliveries.unitPrice,
          amount: sql<string>`(${deliveries.quantity} * ${deliveries.unitPrice})::numeric`,
        })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.customerId, partyId),
            eq(deliveries.status, "DELIVERED"),
            gte(deliveries.deliveryDate, period.start),
            lte(deliveries.deliveryDate, serviceEnd),
          ),
        )
        .orderBy(asc(deliveries.deliveryDate));

      if (lines.length) {
        await tx
          .insert(customerInvoiceItems)
          .values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
      }

      const [totals] = await tx
        .select({
          amount: sql<string>`coalesce(sum(${customerInvoiceItems.amount}), 0)::numeric`,
          billableDays: count(),
        })
        .from(customerInvoiceItems)
        .where(eq(customerInvoiceItems.invoiceId, invoice.id));

      await tx
        .update(customerInvoices)
        .set({
          amount: totals?.amount ?? "0",
          billableDays: totals?.billableDays ?? 0,
        })
        .where(eq(customerInvoices.id, invoice.id));

      return { invoiceId: invoice.id, created: true };
    });
  }

  const [supplier] = await db
    .select({ userId: suppliers.userId })
    .from(suppliers)
    .where(and(eq(suppliers.id, partyId), userId ? eq(suppliers.userId, userId) : undefined))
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
        userId ? eq(supplierInvoices.userId, userId) : undefined,
      ),
    )
    .limit(1);

  if (existing) {
    return { invoiceId: existing.id, created: false };
  }

  const serviceEnd = asOfDate < period.end ? asOfDate : period.end;

  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(supplierInvoices)
      .values({
        supplierId: partyId,
        userId: supplier.userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        servicePeriodStart: period.start,
        servicePeriodEnd: serviceEnd,
        billableDays: 0,
        amount: "0",
        isProrated: serviceEnd < period.end,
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
      const [existingAfterConflict] = await tx
        .select({ id: supplierInvoices.id })
        .from(supplierInvoices)
        .where(
          and(
            eq(supplierInvoices.supplierId, partyId),
            eq(supplierInvoices.billingPeriodStart, period.start),
            eq(supplierInvoices.billingPeriodEnd, period.end),
            userId ? eq(supplierInvoices.userId, userId) : undefined,
          ),
        )
        .limit(1);
      return { invoiceId: existingAfterConflict!.id, created: false };
    }

    const lines = await tx
      .select({
        purchaseId: purchases.id,
        serviceDate: purchases.purchaseDate,
        quantity: purchases.quantity,
        unitPrice: purchases.unitPrice,
        amount: sql<string>`(${purchases.quantity} * ${purchases.unitPrice})::numeric`,
      })
      .from(purchases)
      .where(
        and(
          eq(purchases.supplierId, partyId),
          eq(purchases.status, "PURCHASED"),
          gte(purchases.purchaseDate, period.start),
          lte(purchases.purchaseDate, serviceEnd),
        ),
      )
      .orderBy(asc(purchases.purchaseDate));

    if (lines.length) {
      await tx
        .insert(supplierInvoiceItems)
        .values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
    }

    const [totals] = await tx
      .select({
        amount: sql<string>`coalesce(sum(${supplierInvoiceItems.amount}), 0)::numeric`,
        billableDays: count(),
        cowAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'COW' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric`,
        buffaloAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'BUFFALO' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric`,
      })
      .from(supplierInvoiceItems)
      .innerJoin(purchases, eq(supplierInvoiceItems.purchaseId, purchases.id))
      .where(eq(supplierInvoiceItems.invoiceId, invoice.id));

    await tx
      .update(supplierInvoices)
      .set({
        amount: totals?.amount ?? "0",
        cowAmount: totals?.cowAmount ?? "0",
        buffaloAmount: totals?.buffaloAmount ?? "0",
        billableDays: totals?.billableDays ?? 0,
      })
      .where(eq(supplierInvoices.id, invoice.id));

    return { invoiceId: invoice.id, created: true };
  });
}

export async function listInvoices(kind: InvoiceKind, year: number, month: number, userId?: string) {
  return cachedQuery(
    `invoices-${kind}-${userId ?? "all"}-${year}-${month}`,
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
              userId ? eq(customerInvoices.userId, userId) : undefined,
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
            userId ? eq(supplierInvoices.userId, userId) : undefined,
          ),
        )
        .orderBy(asc(suppliers.name));
    },
    { ttlSeconds: 60, tags: ["invoices"] }
  );
}

export async function getInvoice(kind: "customer", invoiceId: string, userId?: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: (typeof customerInvoiceItems.$inferSelect)[];
} | null>;
export async function getInvoice(kind: "supplier", invoiceId: string, userId?: string): Promise<{
  invoice: typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: (typeof supplierInvoiceItems.$inferSelect)[];
} | null>;
export async function getInvoice(kind: InvoiceKind, invoiceId: string, userId?: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect | typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: (typeof customerInvoiceItems.$inferSelect)[] | (typeof supplierInvoiceItems.$inferSelect)[];
} | null> {
  if (kind === "customer") {
    const where = and(
      eq(customerInvoices.id, invoiceId),
      userId ? eq(customerInvoices.userId, userId) : undefined,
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
    const items = await db
      .select()
      .from(customerInvoiceItems)
      .where(eq(customerInvoiceItems.invoiceId, invoiceId))
      .orderBy(asc(customerInvoiceItems.serviceDate));
    const milkType = invoice.rawMilkType === "BUFFALO" ? "Buffalo Milk" : "Cow Milk";
    return {
      invoice: invoice.invoice,
      partyName: invoice.partyName,
      partyPhone: invoice.partyPhone,
      partyAddress: invoice.partyAddress,
      items,
      milkType,
    };
  }
  const where = and(
    eq(supplierInvoices.id, invoiceId),
    userId ? eq(supplierInvoices.userId, userId) : undefined,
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
  const items = await db
    .select()
    .from(supplierInvoiceItems)
    .where(eq(supplierInvoiceItems.invoiceId, invoiceId))
    .orderBy(asc(supplierInvoiceItems.serviceDate));

  const hasCow = Number(invoice.invoice.cowAmount) > 0;
  const hasBuffalo = Number(invoice.invoice.buffaloAmount) > 0;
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
  return { ...invoice, items, milkType };
}

export async function updateInvoiceStatus(
  kind: InvoiceKind,
  invoiceId: string,
  status: "ISSUED" | "PAID" | "CANCELLED",
  paymentType?: "CASH" | "UPI",
  userId?: string,
) {
  const values =
    status === "PAID"
      ? { status, paidAt: new Date(), paymentType: paymentType ?? "CASH" }
      : { status, paidAt: null, paymentType: null };
  if (kind === "customer") {
    const where = and(
      eq(customerInvoices.id, invoiceId),
      userId ? eq(customerInvoices.userId, userId) : undefined,
    );
    const [result] = await db
      .update(customerInvoices)
      .set(values)
      .where(where)
      .returning({ id: customerInvoices.id });
    if (!result) throw new Error("Customer invoice not found.");
  } else {
    const where = and(
      eq(supplierInvoices.id, invoiceId),
      userId ? eq(supplierInvoices.userId, userId) : undefined,
    );
    const [result] = await db
      .update(supplierInvoices)
      .set(values)
      .where(where)
      .returning({ id: supplierInvoices.id });
    if (!result) throw new Error("Supplier invoice not found.");
  }
}

