import { randomUUID } from "node:crypto";

import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set before seeding the database.");
}

const client = new Client({ connectionString });

function datesBetween(start, end) {
  const dates = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);

  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}

function dayOfWeek(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

async function insertCustomer({ name, email, phone, address, status, startDate, endDate, price, quantity }) {
  const id = randomUUID();
  const subscriptionId = randomUUID();
  await client.query(
    "INSERT INTO customers (id, name, email, phone, address, status) VALUES ($1, $2, $3, $4, $5, $6)",
    [id, name, email, phone, address, status],
  );
  await client.query(
    "INSERT INTO customer_subscriptions (id, customer_id, start_date, end_date, cost_per_litre, default_quantity) VALUES ($1, $2, $3, $4, $5, $6)",
    [subscriptionId, id, startDate, endDate, price, quantity],
  );
  return { id, subscriptionId, endDate, price, quantity };
}

async function insertSupplier({ name, email, phone, address, status, startDate, endDate, price, quantity }) {
  const id = randomUUID();
  const subscriptionId = randomUUID();
  await client.query(
    "INSERT INTO suppliers (id, name, email, phone, address, status) VALUES ($1, $2, $3, $4, $5, $6)",
    [id, name, email, phone, address, status],
  );
  await client.query(
    "INSERT INTO supplier_subscriptions (id, supplier_id, start_date, end_date, cost_per_litre, default_quantity) VALUES ($1, $2, $3, $4, $5, $6)",
    [subscriptionId, id, startDate, endDate, price, quantity],
  );
  return { id, subscriptionId, endDate, price, quantity };
}

async function createCustomerInvoice(customerId, serviceEnd, status) {
  const invoiceId = randomUUID();
  const result = await client.query(
    `INSERT INTO customer_invoices
       (id, customer_id, billing_period_start, billing_period_end, service_period_start, service_period_end, billable_days, amount, is_prorated, status, due_date, paid_at)
     SELECT $1, $2, '2026-09-01', '2026-09-30', '2026-09-01', $3, COUNT(*)::int,
       COALESCE(SUM(quantity * unit_price), 0), $4, $5::invoice_status, '2026-10-07',
       CASE WHEN $5::invoice_status = 'PAID' THEN '2026-10-01T09:00:00+05:30'::timestamptz ELSE NULL END
     FROM deliveries
     WHERE customer_id = $2 AND status = 'DELIVERED' AND delivery_date >= '2026-09-01' AND delivery_date <= $3
     RETURNING id`,
    [invoiceId, customerId, serviceEnd, serviceEnd !== "2026-09-30", status],
  );
  await client.query(
    `INSERT INTO customer_invoice_items (id, invoice_id, delivery_id, service_date, quantity, unit_price, amount)
     SELECT gen_random_uuid(), $1, id, delivery_date, quantity, unit_price, quantity * unit_price
     FROM deliveries
     WHERE customer_id = $2 AND status = 'DELIVERED' AND delivery_date >= '2026-09-01' AND delivery_date <= $3`,
    [result.rows[0].id, customerId, serviceEnd],
  );
}

async function createSupplierInvoice(supplierId, serviceEnd, status) {
  const invoiceId = randomUUID();
  const result = await client.query(
    `INSERT INTO supplier_invoices
       (id, supplier_id, billing_period_start, billing_period_end, service_period_start, service_period_end, billable_days, amount, is_prorated, status, due_date, paid_at)
     SELECT $1, $2, '2026-09-01', '2026-09-30', '2026-09-01', $3, COUNT(*)::int,
       COALESCE(SUM(quantity * unit_price), 0), $4, $5::invoice_status, '2026-10-07',
       CASE WHEN $5::invoice_status = 'PAID' THEN '2026-10-01T09:00:00+05:30'::timestamptz ELSE NULL END
     FROM purchases
     WHERE supplier_id = $2 AND status = 'PURCHASED' AND purchase_date >= '2026-09-01' AND purchase_date <= $3
     RETURNING id`,
    [invoiceId, supplierId, serviceEnd, serviceEnd !== "2026-09-30", status],
  );
  await client.query(
    `INSERT INTO supplier_invoice_items (id, invoice_id, purchase_id, service_date, quantity, unit_price, amount)
     SELECT gen_random_uuid(), $1, id, purchase_date, quantity, unit_price, quantity * unit_price
     FROM purchases
     WHERE supplier_id = $2 AND status = 'PURCHASED' AND purchase_date >= '2026-09-01' AND purchase_date <= $3`,
    [result.rows[0].id, supplierId, serviceEnd],
  );
}

await client.connect();

try {
  await client.query("BEGIN");

  for (const table of [
    "customer_invoice_items",
    "supplier_invoice_items",
    "customer_invoices",
    "supplier_invoices",
    "deliveries",
    "purchases",
    "customer_subscriptions",
    "supplier_subscriptions",
    "customers",
    "suppliers",
  ]) {
    await client.query(`DELETE FROM ${table}`);
  }

  const ananya = await insertCustomer({ name: "Ananya Iyer", email: "ananya@example.test", phone: "9876500011", address: "12 Lake View Road", status: "ACTIVE", startDate: "2026-09-01", endDate: null, price: "64.00", quantity: "1.000" });
  const ravi = await insertCustomer({ name: "Ravi Menon", email: "ravi@example.test", phone: "9876500012", address: "8 Market Street", status: "ACTIVE", startDate: "2026-09-01", endDate: null, price: "62.00", quantity: "0.500" });
  const meera = await insertCustomer({ name: "Meera Shah", email: "meera@example.test", phone: "9876500013", address: "41 Garden Lane", status: "INACTIVE", startDate: "2026-09-01", endDate: "2026-09-18", price: "65.00", quantity: "1.500" });
  const hillside = await insertSupplier({ name: "Hillside Dairy", email: "hillside@example.test", phone: "9876500101", address: "Hillside Farm, North Road", status: "ACTIVE", startDate: "2026-09-01", endDate: null, price: "46.00", quantity: "60.000" });
  const riverbend = await insertSupplier({ name: "Riverbend Farm", email: "riverbend@example.test", phone: "9876500102", address: "Riverbend, East Road", status: "ACTIVE", startDate: "2026-09-01", endDate: null, price: "47.50", quantity: "35.000" });
  const formerSupplier = await insertSupplier({ name: "Green Field Co-op", email: "greenfield@example.test", phone: "9876500103", address: "Old Mill Road", status: "INACTIVE", startDate: "2026-09-01", endDate: "2026-09-15", price: "45.00", quantity: "25.000" });

  for (const date of datesBetween("2026-09-01", "2026-10-02")) {
    const weekday = dayOfWeek(date);
    const customerRecords = [
      [ananya, weekday === 0 ? "SKIPPED" : "DELIVERED", weekday === 3 ? "1.500" : ananya.quantity],
      [ravi, weekday === 6 ? "SKIPPED" : "DELIVERED", weekday === 2 ? "1.000" : ravi.quantity],
      [meera, date <= meera.endDate ? (weekday === 0 ? "SKIPPED" : "DELIVERED") : null, meera.quantity],
    ];
    for (const [customer, status, quantity] of customerRecords) {
      if (!status) continue;
      await client.query(
        "INSERT INTO deliveries (id, customer_id, subscription_id, delivery_date, quantity, unit_price, status) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [randomUUID(), customer.id, customer.subscriptionId, date, status === "DELIVERED" ? quantity : "0.000", customer.price, status],
      );
    }

    const supplierRecords = [
      [hillside, weekday === 0 ? "SKIPPED" : "PURCHASED", weekday === 4 ? "65.000" : hillside.quantity],
      [riverbend, weekday === 6 ? "SKIPPED" : "PURCHASED", weekday === 1 ? "40.000" : riverbend.quantity],
      [formerSupplier, date <= formerSupplier.endDate ? (weekday === 0 ? "SKIPPED" : "PURCHASED") : null, formerSupplier.quantity],
    ];
    for (const [supplier, status, quantity] of supplierRecords) {
      if (!status) continue;
      await client.query(
        "INSERT INTO purchases (id, supplier_id, subscription_id, purchase_date, quantity, unit_price, status) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [randomUUID(), supplier.id, supplier.subscriptionId, date, status === "PURCHASED" ? quantity : "0.000", supplier.price, status],
      );
    }
  }

  await createCustomerInvoice(ananya.id, "2026-09-30", "ISSUED");
  await createCustomerInvoice(ravi.id, "2026-09-30", "PAID");
  await createCustomerInvoice(meera.id, "2026-09-18", "ISSUED");
  await createSupplierInvoice(hillside.id, "2026-09-30", "ISSUED");
  await createSupplierInvoice(riverbend.id, "2026-09-30", "PAID");
  await createSupplierInvoice(formerSupplier.id, "2026-09-15", "ISSUED");

  await client.query("COMMIT");
  console.log("Demo business data seeded. Better Auth users and sessions were preserved.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
