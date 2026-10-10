import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

import { Client } from "pg";

const args = process.argv.slice(2);
const fileIndex = args.indexOf("--file");
const sourceFile = fileIndex >= 0 ? args[fileIndex + 1] : undefined;
const untilIndex = args.indexOf("--until");
const purchaseFiles = args.reduce((files, argument, index) => argument === "--purchase-file" && args[index + 1] ? [...files, args[index + 1]] : files, []);
const apply = args.includes("--apply");
const connectionString = process.env.DATABASE_URL;
const prices = [100, 110, 120];

// Last business date to import. Change this (or pass --until YYYY-MM-DD) when seeding again.
// Days after this date are left empty for manual daily-tracker entry.
const LAST_SEEDED_DATE = untilIndex >= 0 ? args[untilIndex + 1] : "2026-10-07";
const IMPORT_START_DATE = "2025-11-01";

if (!/^\d{4}-\d{2}-\d{2}$/.test(LAST_SEEDED_DATE)) throw new Error("LAST_SEEDED_DATE / --until must be YYYY-MM-DD.");
if (!sourceFile) throw new Error("Pass the spreadsheet CSV with --file <path>.");
if (purchaseFiles.length !== 2) throw new Error("Pass both supplier sheets with --purchase-file <path>.");
if (!connectionString) throw new Error("DATABASE_URL must be set before importing.");

const currentMonthStart = `${LAST_SEEDED_DATE.slice(0, 7)}-01`;
const previousMonthStart = shiftMonth(currentMonthStart, -1);

function shiftMonth(date, delta) {
  const value = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  value.setUTCMonth(value.getUTCMonth() + delta);
  return `${value.toISOString().slice(0, 7)}-01`;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') { value += '"'; index += 1; }
      else if (character === '"') quoted = false;
      else value += character;
    } else if (character === '"') quoted = true;
    else if (character === ",") { row.push(value.trim()); value = ""; }
    else if (character === "\n") { row.push(value.trim()); rows.push(row); row = []; value = ""; }
    else if (character !== "\r") value += character;
  }
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function dateFromCell(value) {
  const match = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function parseQuantity(value) {
  const trimmed = value.replace(/\s/g, "");
  if (!trimmed || trimmed === "0") return 0;
  if (/^\d+\/\d+$/.test(trimmed)) { const [top, bottom] = trimmed.split("/").map(Number); return top / bottom; }
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? numeric : 0;
}

function parseMoney(value) {
  const cleaned = value.replace(/[₹,\s]/g, "");
  if (!cleaned) return null;
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) ? numeric : null;
}

function formatNumeric(value, scale) { return value.toFixed(scale); }

function tenthOfNextMonth(date) {
  const value = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  value.setUTCMonth(value.getUTCMonth() + 1);
  return `${value.toISOString().slice(0, 7)}-10T00:00:00+05:30`;
}

function latestPaymentDate(rows, customerColumn) {
  let latest = null;
  for (const row of rows) {
    if (row[0] !== "Paid Date") continue;
    const date = dateFromCell(row[customerColumn]);
    if (date && (!latest || date > latest)) latest = date;
  }
  return latest;
}

function defaultQuantity(entries) {
  const latest = [...entries].reverse().find((entry) => entry.quantity > 0);
  return formatNumeric(latest?.quantity || 1, 3);
}

function parseMonths(rows) {
  const months = [];
  for (let start = 0; start < rows.length; start += 1) {
    if (rows[start][0] !== "Name") continue;
    const end = rows.findIndex((row, index) => index > start && row[0] === "Name");
    const block = rows.slice(start, end === -1 ? rows.length : end);
    const dates = block.map((row) => dateFromCell(row[0])).filter((date) => date && date >= IMPORT_START_DATE && date <= LAST_SEEDED_DATE);
    if (!dates.length) continue;
    const firstDate = dates[0];
    const extraColumn = block[0].findIndex((cell) => cell.toLowerCase().startsWith("extra"));
    const customerEnd = extraColumn === -1 ? block[0].length : extraColumn;
    const customers = block[0].slice(1, customerEnd).map((name, index) => ({ name, column: index + 1 })).filter(({ name }) => name);
    const dueRow = block.find((row) => row[0] === "DUE");
    const balanceRow = block.find((row) => row[0] === "Balance");
    if (!dueRow) throw new Error(`No DUE row found for ${firstDate.slice(0, 7)}.`);
    const activities = block.filter((row) => {
      const date = dateFromCell(row[0]);
      return date && date >= IMPORT_START_DATE && date <= LAST_SEEDED_DATE;
    });
    months.push({ block, firstDate, dates, customers, activities, dueRow, balanceRow });
  }
  return months;
}

const rows = parseCsv(await readFile(sourceFile, "utf8"));
const months = parseMonths(rows);
const invoices = [];
const deliveries = [];
const priceMismatches = [];

for (const month of months) {
  for (const customer of month.customers) {
    const entries = month.activities.map((row) => ({ date: dateFromCell(row[0]), quantity: parseQuantity(row[customer.column]) }));
    const totalLitres = entries.reduce((total, entry) => total + entry.quantity, 0);
    const due = parseMoney(month.dueRow[customer.column]);
    if (!totalLitres && !due) continue;
    if (!totalLitres || due === null) {
      priceMismatches.push(`${month.firstDate.slice(0, 7)} ${customer.name}: litres=${totalLitres}, due=${due}`);
      continue;
    }
    const rawPrice = due / totalLitres;
    const unitPrice = prices.reduce((closest, price) => Math.abs(price - rawPrice) < Math.abs(closest - rawPrice) ? price : closest, prices[0]);
    const derivedAmount = totalLitres * unitPrice;
    if (Math.abs(derivedAmount - due) > 0.01) priceMismatches.push(`${month.firstDate.slice(0, 7)} ${customer.name}: due=${due}, derived=${derivedAmount.toFixed(2)}, raw price=${rawPrice.toFixed(4)}`);
    const balance = month.balanceRow ? parseMoney(month.balanceRow[customer.column]) : due;
    invoices.push({ name: customer.name, periodStart: month.firstDate.slice(0, 7) + "-01", periodEnd: month.dates.at(-1), serviceStart: entries.find((entry) => entry.quantity > 0)?.date ?? month.firstDate, serviceEnd: entries.filter((entry) => entry.quantity > 0).at(-1)?.date ?? month.dates.at(-1), unitPrice, balance, paidAt: latestPaymentDate(month.block, customer.column), defaultQuantity: defaultQuantity(entries) });
    for (const entry of entries) deliveries.push({ name: customer.name, date: entry.date, quantity: entry.quantity, unitPrice, periodStart: month.firstDate.slice(0, 7) + "-01" });
  }
}

const activeCustomerNames = new Set(deliveries.filter((delivery) => delivery.date === LAST_SEEDED_DATE).map((delivery) => delivery.name));

async function parseSupplier(file, milkType) {
  const sheet = parseCsv(await readFile(file, "utf8"));
  const supplierName = (sheet[0]?.join(" ").match(/Purchased from-\s*([^,]+)/i)?.[1] ?? "Imported supplier").trim();
  const dataStart = sheet.findIndex((row) => row[0] === "Date");
  const records = sheet.slice(dataStart + 1).map((row) => ({ date: dateFromCell(row[0]), quantity: parseQuantity(row[1] ?? ""), cost: parseMoney(row[2] ?? "") })).filter((row) => row.date && row.date >= IMPORT_START_DATE && row.date <= LAST_SEEDED_DATE && row.quantity > 0).map((row) => ({ ...row, unitPrice: row.cost / row.quantity }));
  return { supplierName, milkType, records };
}

const supplierSheets = [await parseSupplier(purchaseFiles[0], "BUFFALO"), await parseSupplier(purchaseFiles[1], "COW")];

console.log(`Seeding through ${LAST_SEEDED_DATE}. Current month ${currentMonthStart.slice(0, 7)} will have daily records but no invoices.`);
console.log(`Parsed ${months.length} monthly blocks, ${new Set(invoices.map((invoice) => invoice.name)).size} customers, ${deliveries.length} daily rows, ${invoices.filter((invoice) => invoice.periodStart < currentMonthStart).length} customer invoices, and ${supplierSheets.reduce((total, sheet) => total + sheet.records.length, 0)} supplier purchase rows.`);
console.log(`Active customers (record on ${LAST_SEEDED_DATE}): ${activeCustomerNames.size}. Active suppliers: ${supplierSheets.filter((sheet) => sheet.records.some((record) => record.date === LAST_SEEDED_DATE)).map((sheet) => sheet.supplierName).join(", ") || "none"}.`);
if (priceMismatches.length) {
  console.error("Price reconciliation mismatches:");
  priceMismatches.forEach((mismatch) => console.error(`- ${mismatch}`));
  if (apply) throw new Error("Import cancelled: spreadsheet DUE amounts do not reconcile with price bands.");
}
if (!apply) {
  console.log("Dry run only. Re-run with --apply after reviewing the reconciliation output.");
  process.exit(0);
}

const client = new Client({ connectionString });
await client.connect();
try {
  await client.query("BEGIN");
  const owner = await client.query("SELECT id FROM users WHERE lower(email) = lower($1) LIMIT 1", ["shiva@gmail.com"]);
  if (!owner.rowCount) throw new Error("Seed blocked: shiva@gmail.com does not exist in the Better Auth users table.");
  await client.query("DELETE FROM customer_invoice_items");
  await client.query("DELETE FROM supplier_invoice_items");
  await client.query("DELETE FROM customer_invoices");
  await client.query("DELETE FROM supplier_invoices");
  await client.query("DELETE FROM deliveries");
  await client.query("DELETE FROM purchases");
  await client.query("DELETE FROM customer_subscriptions");
  await client.query("DELETE FROM supplier_subscriptions");
  await client.query("DELETE FROM customers");
  await client.query("DELETE FROM suppliers");

  const customerIds = new Map();
  for (const name of new Set(invoices.map((invoice) => invoice.name))) {
    const id = randomUUID();
    customerIds.set(name, id);
    const milkType = /cow\s*milk/i.test(name) ? "COW" : "BUFFALO";
    await client.query("INSERT INTO customers (id, name, phone, address, status, milk_type) VALUES ($1, $2, $3, $4, $5, $6)", [id, name, "LEGACY-IMPORT", "Imported from legacy sales sheet", activeCustomerNames.has(name) ? "ACTIVE" : "INACTIVE", milkType]);
  }

  for (const invoice of invoices) {
    const customerId = customerIds.get(invoice.name);
    const isCurrentMonth = invoice.periodStart === currentMonthStart;
    const subscriptionEnd = isCurrentMonth && activeCustomerNames.has(invoice.name) ? null : invoice.periodEnd;
    const subscriptionId = randomUUID();
    await client.query("INSERT INTO customer_subscriptions (id, customer_id, start_date, end_date, cost_per_litre, default_quantity) VALUES ($1, $2, $3, $4, $5, $6)", [subscriptionId, customerId, invoice.periodStart, subscriptionEnd, formatNumeric(invoice.unitPrice, 2), invoice.defaultQuantity]);
    const invoiceDeliveries = deliveries.filter((delivery) => delivery.name === invoice.name && delivery.periodStart === invoice.periodStart);
    const deliveryValues = [];
    const deliveryParameters = [];
    for (const delivery of invoiceDeliveries) {
      const offset = deliveryParameters.length;
      deliveryValues.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7})`);
      deliveryParameters.push(randomUUID(), customerId, subscriptionId, delivery.date, formatNumeric(delivery.quantity, 3), formatNumeric(delivery.unitPrice, 2), delivery.quantity > 0 ? "DELIVERED" : "SKIPPED");
    }
    if (deliveryValues.length) await client.query(`INSERT INTO deliveries (id, customer_id, subscription_id, delivery_date, quantity, unit_price, status) VALUES ${deliveryValues.join(", ")}`, deliveryParameters);
    if (isCurrentMonth) continue;
    const historicalPaid = invoice.periodStart < previousMonthStart;
    const status = historicalPaid ? "PAID" : "ISSUED";
    const invoiceId = randomUUID();
    const inserted = await client.query(`INSERT INTO customer_invoices (id, customer_id, billing_period_start, billing_period_end, service_period_start, service_period_end, billable_days, amount, is_prorated, status, paid_at)
      SELECT $1, $2, $3, $4, $5, $6, COUNT(*)::int, COALESCE(SUM(quantity * unit_price), 0), false, $7::invoice_status, $8::timestamptz
      FROM deliveries WHERE customer_id = $2 AND delivery_date >= $3 AND delivery_date <= $4 AND status = 'DELIVERED' RETURNING id`, [invoiceId, customerId, invoice.periodStart, invoice.periodEnd, invoice.serviceStart, invoice.serviceEnd, status, historicalPaid ? tenthOfNextMonth(invoice.periodEnd) : null]);
    await client.query(`INSERT INTO customer_invoice_items (id, invoice_id, delivery_id, service_date, quantity, unit_price, amount)
      SELECT gen_random_uuid(), $1, id, delivery_date, quantity, unit_price, quantity * unit_price FROM deliveries
      WHERE customer_id = $2 AND delivery_date >= $3 AND delivery_date <= $4 AND status = 'DELIVERED'`, [inserted.rows[0].id, customerId, invoice.periodStart, invoice.periodEnd]);
  }
  await client.query("UPDATE deliveries SET milk_type = customers.milk_type FROM customers WHERE deliveries.customer_id = customers.id");
  for (const sheet of supplierSheets) {
    const supplierId = randomUUID();
    const active = sheet.records.some((record) => record.date === LAST_SEEDED_DATE);
    await client.query("INSERT INTO suppliers (id, name, phone, address, status) VALUES ($1, $2, $3, $4, $5)", [supplierId, sheet.supplierName, "LEGACY-IMPORT", "Dundigal (imported purchase sheet)", active ? "ACTIVE" : "INACTIVE"]);
    for (const period of [...new Set(sheet.records.map((record) => record.date.slice(0, 7)))]) {
      const records = sheet.records.filter((record) => record.date.startsWith(period));
      const subscriptionId = randomUUID(); const start = `${period}-01`;
      const isCurrentMonth = start === currentMonthStart;
      const end = isCurrentMonth && active ? null : records.at(-1).date;
      await client.query("INSERT INTO supplier_subscriptions (id, supplier_id, milk_type, start_date, end_date, cost_per_litre, default_quantity) VALUES ($1, $2, $3, $4, $5, $6, $7)", [subscriptionId, supplierId, sheet.milkType, start, end, formatNumeric(records[0].unitPrice, 2), formatNumeric(records.at(-1).quantity, 3)]);
      const values = []; const params = [];
      for (const record of records) { const i = params.length; values.push(`($${i + 1},$${i + 2},$${i + 3},$${i + 4},$${i + 5},$${i + 6},$${i + 7},$${i + 8})`); params.push(randomUUID(), supplierId, subscriptionId, record.date, formatNumeric(record.quantity, 3), formatNumeric(record.unitPrice, 2), sheet.milkType, "PURCHASED"); }
      await client.query(`INSERT INTO purchases (id, supplier_id, subscription_id, purchase_date, quantity, unit_price, milk_type, status) VALUES ${values.join(",")}`, params);
      if (isCurrentMonth) continue;
      const paid = start < previousMonthStart; const invoiceId = randomUUID();
      const invoice = await client.query(`INSERT INTO supplier_invoices (id, supplier_id, billing_period_start, billing_period_end, service_period_start, service_period_end, billable_days, amount, cow_amount, buffalo_amount, is_prorated, status, paid_at) SELECT $1,$2,$3,$4,$3,$4,COUNT(*)::int,COALESCE(SUM(quantity*unit_price),0),COALESCE(SUM(CASE WHEN milk_type='COW' THEN quantity*unit_price ELSE 0 END),0),COALESCE(SUM(CASE WHEN milk_type='BUFFALO' THEN quantity*unit_price ELSE 0 END),0),false,$5::invoice_status,$6::timestamptz FROM purchases WHERE supplier_id=$2 AND purchase_date >= $3 AND purchase_date <= $4 RETURNING id`, [invoiceId, supplierId, start, records.at(-1).date, paid ? "PAID" : "ISSUED", paid ? tenthOfNextMonth(records.at(-1).date) : null]);
      await client.query("INSERT INTO supplier_invoice_items (id, invoice_id, purchase_id, service_date, quantity, unit_price, amount) SELECT gen_random_uuid(), $1, id, purchase_date, quantity, unit_price, quantity * unit_price FROM purchases WHERE supplier_id=$2 AND purchase_date >= $3 AND purchase_date <= $4", [invoice.rows[0].id, supplierId, start, records.at(-1).date]);
    }
  }
  await client.query("COMMIT");
  console.log(`Legacy data imported through ${LAST_SEEDED_DATE}. Open subscriptions kept for active customers/suppliers. No invoices generated for ${currentMonthStart.slice(0, 7)}.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally { await client.end(); }
