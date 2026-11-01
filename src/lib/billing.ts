import { and, asc, desc, eq, gte, isNull, lte, min, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers } from "@/db/schema/customers";
import { deliveries, purchases } from "@/db/schema/daily-records";
import { customerInvoiceItems, customerInvoices, supplierInvoiceItems, supplierInvoices } from "@/db/schema/invoices";
import { suppliers } from "@/db/schema/suppliers";
import { customerSubscriptions, supplierSubscriptions } from "@/db/schema/subscriptions";

import { billingPeriod, indiaBusinessDate, mayGeneratePeriod, type BillingPeriod } from "./billing-utils";
import { cachedQuery } from "./cache";

type InvoiceKind = "customer" | "supplier";

async function createCustomerInvoice(
  customerId: string,
  _status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  if (!mayGeneratePeriod(period)) return false;
  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(customerInvoices)
      .values({
        customerId,
        userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        billableDays: 0,
        amount: "0",
        status: "ISSUED",
      })
      .onConflictDoNothing({ target: [customerInvoices.customerId, customerInvoices.billingPeriodStart, customerInvoices.billingPeriodEnd] })
      .returning({ id: customerInvoices.id });
    if (!invoice) return false;
    const lines = await tx
      .select({
        deliveryId: deliveries.id,
        serviceDate: deliveries.deliveryDate,
        quantity: deliveries.quantity,
        unitPrice: deliveries.unitPrice,
        amount: sql<string>`case when ${deliveries.status} = 'DELIVERED' then (${deliveries.quantity} * ${deliveries.unitPrice})::numeric else 0 end`,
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
    if (lines.length) await tx.insert(customerInvoiceItems).values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
    const [totals] = await tx
      .select({
        amount: sql<string>`coalesce(sum(${customerInvoiceItems.amount}), 0)::numeric`,
        billableDays: sql<number>`coalesce(count(case when ${customerInvoiceItems.amount} > 0 then 1 end), 0)::int`,
      })
      .from(customerInvoiceItems)
      .where(eq(customerInvoiceItems.invoiceId, invoice.id));
    await tx.update(customerInvoices).set({ amount: totals?.amount ?? "0", billableDays: totals?.billableDays ?? 0 }).where(eq(customerInvoices.id, invoice.id));
    return true;
  });
}

async function createSupplierInvoice(
  supplierId: string,
  _status: "ACTIVE" | "INACTIVE",
  period: BillingPeriod,
  userId: string,
) {
  if (!mayGeneratePeriod(period)) return false;
  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(supplierInvoices)
      .values({
        supplierId,
        userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        billableDays: 0,
        amount: "0",
        status: "ISSUED",
      })
      .onConflictDoNothing({ target: [supplierInvoices.supplierId, supplierInvoices.billingPeriodStart, supplierInvoices.billingPeriodEnd] })
      .returning({ id: supplierInvoices.id });
    if (!invoice) return false;
    const lines = await tx
      .select({
        purchaseId: purchases.id,
        serviceDate: purchases.purchaseDate,
        quantity: purchases.quantity,
        unitPrice: purchases.unitPrice,
        amount: sql<string>`case when ${purchases.status} = 'PURCHASED' then (${purchases.quantity} * ${purchases.unitPrice})::numeric else 0 end`,
      })
      .from(purchases)
      .where(
        and(
          eq(purchases.supplierId, supplierId),
          gte(purchases.purchaseDate, period.start),
          lte(purchases.purchaseDate, period.end),
        ),
      )
      .orderBy(asc(purchases.purchaseDate));
    if (lines.length) await tx.insert(supplierInvoiceItems).values(lines.map((line) => ({ invoiceId: invoice.id, ...line })));
    const [totals] = await tx
      .select({
        amount: sql<string>`coalesce(sum(${supplierInvoiceItems.amount}), 0)::numeric`,
        billableDays: sql<number>`coalesce(count(case when ${supplierInvoiceItems.amount} > 0 then 1 end), 0)::int`,
        cowAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'COW' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric`,
        buffaloAmount: sql<string>`coalesce(sum(case when ${purchases.milkType} = 'BUFFALO' then ${supplierInvoiceItems.amount} else 0 end), 0)::numeric`,
      })
      .from(supplierInvoiceItems)
      .innerJoin(purchases, eq(supplierInvoiceItems.purchaseId, purchases.id))
      .where(eq(supplierInvoiceItems.invoiceId, invoice.id));
    await tx.update(supplierInvoices).set({
      amount: totals?.amount ?? "0",
      cowAmount: totals?.cowAmount ?? "0",
      buffaloAmount: totals?.buffaloAmount ?? "0",
      billableDays: totals?.billableDays ?? 0,
    }).where(eq(supplierInvoices.id, invoice.id));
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

    return db.transaction(async (tx) => {
      const [invoice] = await tx
        .insert(customerInvoices)
        .values({
          customerId: partyId,
          userId: customer.userId,
          billingPeriodStart: period.start,
          billingPeriodEnd: period.end,
          billableDays: 0,
          amount: "0",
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
          amount: sql<string>`case when ${deliveries.status} = 'DELIVERED' then (${deliveries.quantity} * ${deliveries.unitPrice})::numeric else 0 end`,
        })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.customerId, partyId),
            gte(deliveries.deliveryDate, period.start),
            lte(deliveries.deliveryDate, period.end),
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
          billableDays: sql<number>`coalesce(count(case when ${customerInvoiceItems.amount} > 0 then 1 end), 0)::int`,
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

  return db.transaction(async (tx) => {
    const [invoice] = await tx
      .insert(supplierInvoices)
      .values({
        supplierId: partyId,
        userId: supplier.userId,
        billingPeriodStart: period.start,
        billingPeriodEnd: period.end,
        billableDays: 0,
        amount: "0",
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
        amount: sql<string>`case when ${purchases.status} = 'PURCHASED' then (${purchases.quantity} * ${purchases.unitPrice})::numeric else 0 end`,
      })
      .from(purchases)
      .where(
        and(
          eq(purchases.supplierId, partyId),
          gte(purchases.purchaseDate, period.start),
          lte(purchases.purchaseDate, period.end),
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
        billableDays: sql<number>`coalesce(count(case when ${supplierInvoiceItems.amount} > 0 then 1 end), 0)::int`,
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

export type InvoicePartyItem = {
  id: string;
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  status: string;
  milkType?: string | null;
};

export async function getInvoice(kind: "customer", invoiceId: string, userId?: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
} | null>;
export async function getInvoice(kind: "supplier", invoiceId: string, userId?: string): Promise<{
  invoice: typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
} | null>;
export async function getInvoice(kind: InvoiceKind, invoiceId: string, userId?: string): Promise<{
  invoice: typeof customerInvoices.$inferSelect | typeof supplierInvoices.$inferSelect;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType: string;
  items: InvoicePartyItem[];
  activeStartDate: string;
  activeEndDate: string;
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

    let items: InvoicePartyItem[] = deliveryRows.map((d) => ({
      id: d.id,
      serviceDate: d.serviceDate,
      quantity: d.quantity,
      unitPrice: d.unitPrice,
      amount: d.amount,
      status: d.status,
      milkType: d.milkType,
    }));

    if (items.length === 0) {
      const dbItems = await db
        .select({
          id: customerInvoiceItems.id,
          serviceDate: customerInvoiceItems.serviceDate,
          quantity: customerInvoiceItems.quantity,
          unitPrice: customerInvoiceItems.unitPrice,
          amount: customerInvoiceItems.amount,
          status: deliveries.status,
        })
        .from(customerInvoiceItems)
        .leftJoin(deliveries, eq(customerInvoiceItems.deliveryId, deliveries.id))
        .where(eq(customerInvoiceItems.invoiceId, invoiceId))
        .orderBy(asc(customerInvoiceItems.serviceDate));

      items = dbItems.map((it) => ({
        id: it.id,
        serviceDate: it.serviceDate,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        amount: it.amount,
        status: it.status ?? (parseFloat(it.quantity) > 0 ? "DELIVERED" : "SKIPPED"),
      }));
    }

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

  let items: InvoicePartyItem[] = purchaseRows.map((p) => ({
    id: p.id,
    serviceDate: p.serviceDate,
    quantity: p.quantity,
    unitPrice: p.unitPrice,
    amount: p.amount,
    status: p.status,
    milkType: p.milkType,
  }));

  if (items.length === 0) {
    const dbItems = await db
      .select({
        id: supplierInvoiceItems.id,
        serviceDate: supplierInvoiceItems.serviceDate,
        quantity: supplierInvoiceItems.quantity,
        unitPrice: supplierInvoiceItems.unitPrice,
        amount: supplierInvoiceItems.amount,
        status: purchases.status,
        milkType: purchases.milkType,
      })
      .from(supplierInvoiceItems)
      .leftJoin(purchases, eq(supplierInvoiceItems.purchaseId, purchases.id))
      .where(eq(supplierInvoiceItems.invoiceId, invoiceId))
      .orderBy(asc(supplierInvoiceItems.serviceDate));

    items = dbItems.map((it) => ({
      id: it.id,
      serviceDate: it.serviceDate,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      amount: it.amount,
      status: it.status ?? (parseFloat(it.quantity) > 0 ? "PURCHASED" : "SKIPPED"),
      milkType: it.milkType,
    }));
  }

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
  userId?: string,
): Promise<EntityInvoiceRow[]> {
  const where = and(
    eq(customerInvoices.customerId, customerId),
    userId ? eq(customerInvoices.userId, userId) : undefined,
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
  userId?: string,
): Promise<EntityInvoiceRow[]> {
  const where = and(
    eq(supplierInvoices.supplierId, supplierId),
    userId ? eq(supplierInvoices.userId, userId) : undefined,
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

