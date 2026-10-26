import { and, asc, count, desc, eq, gte, ilike, isNull, lte, or } from "drizzle-orm";

import { db } from "@/db";
import { purchases } from "@/db/schema/daily-records";
import { supplierInvoiceItems } from "@/db/schema/invoices";
import { suppliers } from "@/db/schema/suppliers";
import { supplierSubscriptions } from "@/db/schema/subscriptions";

import { cachedQuery } from "./cache";
import { indiaBusinessDate } from "./billing-utils";
import { previousBusinessDate, type SupplierFormInput, type SupplierSubscriptionFormInput } from "./customer-validation";

export type SupplierStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
export type SupplierSort = "name" | "status" | "createdAt";

export type SupplierListOptions = {
  page: number;
  pageSize: number;
  query: string;
  status: SupplierStatusFilter;
  timePreference?: "ALL" | "MORNING" | "EVENING";
  sort: SupplierSort;
  direction: "asc" | "desc";
};

function supplierConditions(query: string, status: SupplierStatusFilter, timePreference?: "ALL" | "MORNING" | "EVENING") {
  const conditions = [];
  if (query) {
    const pattern = `%${query}%`;
    conditions.push(or(ilike(suppliers.name, pattern), ilike(suppliers.phone, pattern), ilike(suppliers.email, pattern)));
  }
  if (status !== "ALL") conditions.push(eq(suppliers.status, status));
  if (timePreference && timePreference !== "ALL") conditions.push(eq(suppliers.timePreference, timePreference));
  return conditions.length ? and(...conditions) : undefined;
}

export async function listSuppliers(options: SupplierListOptions) {
  const where = supplierConditions(options.query, options.status, options.timePreference);
  const sortColumn = { name: suppliers.name, status: suppliers.status, createdAt: suppliers.createdAt }[options.sort];
  const ordering = options.direction === "asc" ? asc(sortColumn) : desc(sortColumn);
  const offset = (options.page - 1) * options.pageSize;
  const [rows, totalResult] = await Promise.all([
    db.select().from(suppliers).where(where).orderBy(ordering, asc(suppliers.name)).limit(options.pageSize).offset(offset),
    db.select({ value: count() }).from(suppliers).where(where),
  ]);
  return { rows, total: totalResult[0]?.value ?? 0 };
}

export async function getSupplierDirectorySummary(today = indiaBusinessDate()) {
  return cachedQuery(
    `supplier-directory-summary-${today}`,
    async () => {
      const currentSubscription = and(
        eq(supplierSubscriptions.supplierId, suppliers.id),
        lte(supplierSubscriptions.startDate, today),
        or(isNull(supplierSubscriptions.endDate), gte(supplierSubscriptions.endDate, today)),
      );
      const [[active], milkRows, priceRows] = await Promise.all([
        db.select({ value: count() }).from(suppliers).where(eq(suppliers.status, "ACTIVE")),
        db.select({ milkType: supplierSubscriptions.milkType, value: count() })
          .from(suppliers)
          .innerJoin(supplierSubscriptions, currentSubscription)
          .where(eq(suppliers.status, "ACTIVE"))
          .groupBy(supplierSubscriptions.milkType),
        db.select({ price: supplierSubscriptions.costPerLitre, value: count() })
          .from(suppliers)
          .innerJoin(supplierSubscriptions, currentSubscription)
          .where(eq(suppliers.status, "ACTIVE"))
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
    { ttlSeconds: 60, tags: ["suppliers", "directory"] }
  );
}

export async function getSupplier(supplierId: string) {
  const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, supplierId)).limit(1);
  if (!supplier) return null;
  const subscriptions = await db.select().from(supplierSubscriptions).where(eq(supplierSubscriptions.supplierId, supplierId)).orderBy(desc(supplierSubscriptions.startDate));
  return { supplier, subscriptions };
}

export async function createSupplierWithSubscription(party: SupplierFormInput, subscription: SupplierSubscriptionFormInput) {
  return db.transaction(async (tx) => {
    const [supplier] = await tx.insert(suppliers).values({ ...party, email: party.email || null }).returning({ id: suppliers.id });
    if (!supplier) throw new Error("Supplier could not be created.");
    await tx.insert(supplierSubscriptions).values({ supplierId: supplier.id, ...subscription });
    return supplier;
  });
}

export async function updateSupplier(supplierId: string, input: SupplierFormInput) {
  const [supplier] = await db.update(suppliers).set({ ...input, email: input.email || null }).where(eq(suppliers.id, supplierId)).returning({ id: suppliers.id });
  if (!supplier) throw new Error("Supplier not found.");
}

export async function setSupplierStatus(supplierId: string, status: "ACTIVE" | "INACTIVE") {
  const [supplier] = await db.update(suppliers).set({ status }).where(eq(suppliers.id, supplierId)).returning({ id: suppliers.id });
  if (!supplier) throw new Error("Supplier not found.");
}

export async function addSupplierSubscription(supplierId: string, input: SupplierSubscriptionFormInput) {
  await db.transaction(async (tx) => {
    const [supplier] = await tx.select({ id: suppliers.id }).from(suppliers).where(eq(suppliers.id, supplierId)).limit(1);
    if (!supplier) throw new Error("Supplier not found.");
    const [latest] = await tx.select().from(supplierSubscriptions).where(and(eq(supplierSubscriptions.supplierId, supplierId), eq(supplierSubscriptions.milkType, input.milkType))).orderBy(desc(supplierSubscriptions.startDate)).limit(1);
    if (latest) {
      if (input.startDate <= latest.startDate) throw new Error("A new subscription must start after the latest subscription.");
      if (latest.endDate && input.startDate <= latest.endDate) throw new Error("The new subscription overlaps an existing subscription.");
      if (!latest.endDate) await tx.update(supplierSubscriptions).set({ endDate: previousBusinessDate(input.startDate) }).where(eq(supplierSubscriptions.id, latest.id));
    }
    await tx.insert(supplierSubscriptions).values({ supplierId, ...input });
  });
}

export type SupplierTrackerRow = Awaited<ReturnType<typeof listSupplierTracker>>[number];

export async function listSupplierTracker(date: string) {
  return cachedQuery(
    `supplier-tracker-${date}`,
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
        .where(eq(suppliers.status, "ACTIVE"))
        .orderBy(asc(suppliers.name)),
    { ttlSeconds: 60, tags: ["purchases", `supplier-tracker-${date}`] }
  );
}

export async function upsertSupplierPurchase(input: { supplierId: string; purchaseDate: string; quantity?: string; status: "PURCHASED" | "SKIPPED"; milkType: "COW" | "BUFFALO" }) {
  const [trackerRow] = await db.select({ supplierId: suppliers.id, subscriptionId: supplierSubscriptions.id, defaultQuantity: supplierSubscriptions.defaultQuantity, unitPrice: supplierSubscriptions.costPerLitre, milkType: supplierSubscriptions.milkType })
    .from(suppliers).innerJoin(supplierSubscriptions, and(eq(supplierSubscriptions.supplierId, suppliers.id), lte(supplierSubscriptions.startDate, input.purchaseDate), or(isNull(supplierSubscriptions.endDate), gte(supplierSubscriptions.endDate, input.purchaseDate))))
    .where(and(eq(suppliers.id, input.supplierId), eq(suppliers.status, "ACTIVE"), eq(supplierSubscriptions.milkType, input.milkType))).limit(1);
  if (!trackerRow) throw new Error("An active subscription is required for this supplier and date.");
  const quantity = input.status === "PURCHASED" ? input.quantity ?? trackerRow.defaultQuantity : "0";
  await db.insert(purchases).values({ supplierId: trackerRow.supplierId, subscriptionId: trackerRow.subscriptionId, purchaseDate: input.purchaseDate, quantity, unitPrice: trackerRow.unitPrice, milkType: trackerRow.milkType, status: input.status }).onConflictDoUpdate({
    target: [purchases.supplierId, purchases.purchaseDate, purchases.milkType],
    set: { subscriptionId: trackerRow.subscriptionId, quantity, unitPrice: trackerRow.unitPrice, status: input.status },
  });
}

export async function deleteSupplierPurchase(input: {
  supplierId: string;
  purchaseDate: string;
  milkType: "COW" | "BUFFALO";
}) {
  const [existingPurchase] = await db
    .select({ id: purchases.id })
    .from(purchases)
    .where(
      and(
        eq(purchases.supplierId, input.supplierId),
        eq(purchases.purchaseDate, input.purchaseDate),
        eq(purchases.milkType, input.milkType),
      ),
    )
    .limit(1);

  if (!existingPurchase) return;

  const [invoiceItem] = await db
    .select({ id: supplierInvoiceItems.id })
    .from(supplierInvoiceItems)
    .where(eq(supplierInvoiceItems.purchaseId, existingPurchase.id))
    .limit(1);

  if (invoiceItem) {
    throw new Error("Cannot undo: this purchase is part of a generated invoice.");
  }

  await db
    .delete(purchases)
    .where(eq(purchases.id, existingPurchase.id));
}
