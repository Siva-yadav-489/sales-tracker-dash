import fs from 'node:fs';
import dns from 'node:dns';
import { Pool } from 'pg';
import { hashPassword } from 'better-auth/crypto';

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

const NEON_HOST_SUFFIX = ".neon.tech";
const PUBLIC_DNS_SERVERS = ["8.8.8.8", "1.1.1.1", "8.8.4.4"];
const resolver = new dns.Resolver();
resolver.setServers(PUBLIC_DNS_SERVERS);

const originalLookup = dns.lookup.bind(dns);
dns.lookup = (hostname, options, callback) => {
  if (typeof hostname !== "string" || !hostname.endsWith(NEON_HOST_SUFFIX)) {
    if (typeof options === "function") {
      originalLookup(hostname, options);
    } else {
      originalLookup(hostname, options, callback);
    }
    return;
  }

  let cb;
  let isAll = false;

  if (typeof options === "function") {
    cb = options;
  } else {
    cb = callback;
    if (typeof options === "object" && options !== null) {
      isAll = Boolean(options.all);
    }
  }

  resolver.resolve4(hostname, (err, addresses) => {
    if (!err && addresses && addresses.length > 0) {
      if (isAll) {
        cb(null, addresses.map(addr => ({ address: addr, family: 4 })));
      } else {
        cb(null, addresses[0], 4);
      }
    } else {
      if (typeof options === "function") {
        originalLookup(hostname, options);
      } else {
        originalLookup(hostname, options, callback);
      }
    }
  });
};

// Parse .env
if (fs.existsSync('.env')) {
  const envText = fs.readFileSync('.env', 'utf8');
  for (const line of envText.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).replace(/^["']|["']$/g, '').trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}
const dbUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

const pool = new Pool({
  connectionString: dbUrl,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  console.log('--- Starting Demo Account & Data Seeding ---');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Create or retrieve Demo User
    const demoEmail = process.env.DEMO_USER_EMAIL || 'demouser@gmail.com';
    const demoPasswordPlain = process.env.DEMO_USER_PASSWORD || 'demouser@123';
    const hashedPassword = await hashPassword(demoPasswordPlain);

    let userRes = await client.query('SELECT id FROM users WHERE email = $1', [demoEmail]);
    let userId;

    if (userRes.rows.length === 0) {
      userId = crypto.randomUUID();
      await client.query(
        `INSERT INTO users (id, name, brand_name, email, email_verified, phone, role, created_at, updated_at)
         VALUES ($1, $2, $3, $4, true, $5, 'OWNER', now(), now())`,
        [userId, 'Demo Milk Vendor', 'Gokul Dairy Farm', demoEmail, '9876543210']
      );
      console.log(`Created new demo user with ID: ${userId}`);
    } else {
      userId = userRes.rows[0].id;
      await client.query(
        `UPDATE users SET name = $1, brand_name = $2, phone = $3, updated_at = now() WHERE id = $4`,
        ['Demo Milk Vendor', 'Gokul Dairy Farm', '9876543210', userId]
      );
      console.log(`Found existing demo user ID: ${userId}`);
    }

    // Upsert account in `accounts` for Better Auth
    const accountRes = await client.query(
      `SELECT id FROM accounts WHERE provider_id = 'credential' AND user_id = $1`,
      [userId]
    );

    if (accountRes.rows.length === 0) {
      const accountId = crypto.randomUUID();
      await client.query(
        `INSERT INTO accounts (id, account_id, provider_id, user_id, password, created_at, updated_at)
         VALUES ($1, $2, 'credential', $3, $4, now(), now())`,
        [accountId, userId, userId, hashedPassword]
      );
      console.log('Created better-auth credential account.');
    } else {
      await client.query(
        `UPDATE accounts SET password = $1, updated_at = now() WHERE id = $2`,
        [hashedPassword, accountRes.rows[0].id]
      );
      console.log('Updated better-auth credential account password.');
    }

    // 2. Clean up old demo records for this user to ensure idempotency
    console.log('Cleaning up existing demo entities for user...');
    await client.query('DELETE FROM customer_invoices WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM supplier_invoices WHERE user_id = $1', [userId]);
    await client.query(
      `DELETE FROM deliveries WHERE customer_id IN (SELECT id FROM customers WHERE user_id = $1)`,
      [userId]
    );
    await client.query(
      `DELETE FROM purchases WHERE supplier_id IN (SELECT id FROM suppliers WHERE user_id = $1)`,
      [userId]
    );
    await client.query(
      `DELETE FROM customer_subscriptions WHERE customer_id IN (SELECT id FROM customers WHERE user_id = $1)`,
      [userId]
    );
    await client.query(
      `DELETE FROM supplier_subscriptions WHERE supplier_id IN (SELECT id FROM suppliers WHERE user_id = $1)`,
      [userId]
    );
    await client.query('DELETE FROM customers WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM suppliers WHERE user_id = $1', [userId]);

    // 3. Insert 10 Customers
    console.log('Inserting 10 demo customers & subscriptions...');
    const customerDefs = [
      { name: 'Ramesh Sharma', phone: '9845012341', address: '#104, Sunrise Apts, Indiranagar', milkType: 'COW', timePreference: 'MORNING', qty: '1.000', price: '60.00' },
      { name: 'Priya Patel', phone: '9845012342', address: '#22, Green Glen Layout, Bellandur', milkType: 'COW', timePreference: 'MORNING', qty: '1.500', price: '60.00' },
      { name: 'Rajesh Kumar', phone: '9845012343', address: 'Flat 3B, Royal Palm Enclave', milkType: 'BUFFALO', timePreference: 'EVENING', qty: '2.000', price: '72.00' },
      { name: 'Ananya Iyer', phone: '9845012344', address: '#58, 4th Main, Malleshwaram', milkType: 'COW', timePreference: 'MORNING', qty: '0.500', price: '60.00' },
      { name: 'Suresh Reddy', phone: '9845012345', address: 'Plot 12, Sri Balaji Nagar', milkType: 'BUFFALO', timePreference: 'MORNING', qty: '1.000', price: '72.00' },
      { name: 'Kavitha Nair', phone: '9845012346', address: '#301, Lakeview Heights, HSR Layout', milkType: 'COW', timePreference: 'EVENING', qty: '1.000', price: '60.00' },
      { name: 'Amit Verma', phone: '9845012347', address: '#15, 7th Cross, Koramangala 4th Block', milkType: 'COW', timePreference: 'MORNING', qty: '2.000', price: '60.00' },
      { name: 'Sneha Joshi', phone: '9845012348', address: 'Villa 8, Palm Meadows', milkType: 'BUFFALO', timePreference: 'EVENING', qty: '1.500', price: '72.00' },
      { name: 'Deepak Gupta', phone: '9845012349', address: '#44, 1st Floor, Jayanagar 3rd Block', milkType: 'COW', timePreference: 'MORNING', qty: '1.000', price: '60.00' },
      { name: 'Meenakshi Sundaram', phone: '9845012350', address: '#88, Temple View Street, Basavanagudi', milkType: 'COW', timePreference: 'MORNING', qty: '3.000', price: '60.00' },
    ];

    const customerRecords = [];
    for (const c of customerDefs) {
      const cId = crypto.randomUUID();
      await client.query(
        `INSERT INTO customers (id, user_id, name, phone, address, milk_type, time_preference, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
        [cId, userId, c.name, c.phone, c.address, c.milkType, c.timePreference]
      );

      const subId = crypto.randomUUID();
      await client.query(
        `INSERT INTO customer_subscriptions (id, customer_id, start_date, end_date, cost_per_litre, default_quantity, created_at, updated_at)
         VALUES ($1, $2, '2026-09-01', null, $3, $4, '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
        [subId, cId, c.price, c.qty]
      );

      customerRecords.push({ ...c, id: cId, subId });
    }

    // 4. Insert 2 Suppliers
    console.log('Inserting 2 demo suppliers & subscriptions...');
    // Supplier 1: Balaji Dairy Farms (Farmer Murugan) - Cow milk only (6.000 L)
    const s1Id = crypto.randomUUID();
    await client.query(
      `INSERT INTO suppliers (id, user_id, name, phone, address, time_preference, status, created_at, updated_at)
       VALUES ($1, $2, 'Balaji Dairy Farms (Murugan)', '9443198765', 'Village Kolar Gate, Hoskote Taluk', 'MORNING', 'ACTIVE', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
      [s1Id, userId]
    );

    const s1SubCowId = crypto.randomUUID();
    await client.query(
      `INSERT INTO supplier_subscriptions (id, supplier_id, milk_type, start_date, end_date, cost_per_litre, default_quantity, created_at, updated_at)
       VALUES ($1, $2, 'COW', '2026-09-01', null, '44.00', '6.000', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
      [s1SubCowId, s1Id]
    );

    // Supplier 2: Gowda Milk Producers (Farmer Venkatesh) - Dual: Cow (4.000 L) & Buffalo (4.500 L)
    // Combined with Supplier 1: 6L + 4L = 10L Cow, 4.5L Buffalo = 14.5L total (matches all 10 customers combined)
    const s2Id = crypto.randomUUID();
    await client.query(
      `INSERT INTO suppliers (id, user_id, name, phone, address, time_preference, status, created_at, updated_at)
       VALUES ($1, $2, 'Gowda Milk Producers (Venkatesh)', '9443198766', 'Whitefield Rural Outskirts, Kadugodi', 'MORNING', 'ACTIVE', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
      [s2Id, userId]
    );

    const s2SubCowId = crypto.randomUUID();
    await client.query(
      `INSERT INTO supplier_subscriptions (id, supplier_id, milk_type, start_date, end_date, cost_per_litre, default_quantity, created_at, updated_at)
       VALUES ($1, $2, 'COW', '2026-09-01', null, '45.00', '4.000', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
      [s2SubCowId, s2Id]
    );

    const s2SubBufId = crypto.randomUUID();
    await client.query(
      `INSERT INTO supplier_subscriptions (id, supplier_id, milk_type, start_date, end_date, cost_per_litre, default_quantity, created_at, updated_at)
       VALUES ($1, $2, 'BUFFALO', '2026-09-01', null, '52.00', '4.500', '2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')`,
      [s2SubBufId, s2Id]
    );

    // 5. Generate Dates: Oct 1-31, 2026 and Nov 1-10, 2026
    const allDates = [];
    // October 2026 (1 to 31)
    for (let day = 1; day <= 31; day++) {
      const dd = String(day).padStart(2, '0');
      allDates.push(`2026-10-${dd}`);
    }
    // November 2026 (1 to 10)
    for (let day = 1; day <= 10; day++) {
      const dd = String(day).padStart(2, '0');
      allDates.push(`2026-11-${dd}`);
    }

    console.log(`Generating daily records for ${allDates.length} days (${allDates[0]} to ${allDates[allDates.length - 1]})...`);

    // 6. Deliveries (equal to contracted quantity so purchase and selling quantities match 100%)
    for (const dateStr of allDates) {
      for (let i = 0; i < customerRecords.length; i++) {
        const c = customerRecords[i];
        await client.query(
          `INSERT INTO deliveries (id, customer_id, subscription_id, milk_type, delivery_date, quantity, unit_price, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'DELIVERED', now(), now())`,
          [crypto.randomUUID(), c.id, c.subId, c.milkType, dateStr, c.qty, c.price]
        );
      }
    }
    console.log(`Inserted ${allDates.length * customerRecords.length} customer deliveries.`);

    // 7. Supplier Purchases (Daily purchase equals daily selling quantity: 6L + 4L Cow = 10L, 4.5L Buffalo = 4.5L)
    for (const dateStr of allDates) {
      // Supplier 1: Balaji (COW: 6.000 L @ 44.00)
      await client.query(
        `INSERT INTO purchases (id, supplier_id, subscription_id, milk_type, purchase_date, quantity, unit_price, status, created_at, updated_at)
         VALUES ($1, $2, $3, 'COW', $4, '6.000', '44.00', 'PURCHASED', now(), now())`,
        [crypto.randomUUID(), s1Id, s1SubCowId, dateStr]
      );

      // Supplier 2: Gowda (COW: 4.000 L @ 45.00)
      await client.query(
        `INSERT INTO purchases (id, supplier_id, subscription_id, milk_type, purchase_date, quantity, unit_price, status, created_at, updated_at)
         VALUES ($1, $2, $3, 'COW', $4, '4.000', '45.00', 'PURCHASED', now(), now())`,
        [crypto.randomUUID(), s2Id, s2SubCowId, dateStr]
      );

      // Supplier 2: Gowda (BUFFALO: 4.500 L @ 52.00)
      await client.query(
        `INSERT INTO purchases (id, supplier_id, subscription_id, milk_type, purchase_date, quantity, unit_price, status, created_at, updated_at)
         VALUES ($1, $2, $3, 'BUFFALO', $4, '4.500', '52.00', 'PURCHASED', now(), now())`,
        [crypto.randomUUID(), s2Id, s2SubBufId, dateStr]
      );
    }
    console.log(`Inserted ${allDates.length * 3} supplier purchases.`);

    // 8. Generate Invoices for October 2026 (Complete month)
    console.log('Generating customer & supplier invoices for October 2026...');
    const octStart = '2026-10-01';
    const octEnd = '2026-10-31';

    for (let i = 0; i < customerRecords.length; i++) {
      const c = customerRecords[i];
      const sumRes = await client.query(
        `SELECT
           COALESCE(SUM(quantity * unit_price), 0)::numeric(14,2) AS amount,
           COUNT(CASE WHEN status = 'DELIVERED' AND quantity > 0 THEN 1 END)::int AS billable_days
         FROM deliveries
         WHERE customer_id = $1 AND delivery_date >= $2 AND delivery_date <= $3 AND status = 'DELIVERED'`,
        [c.id, octStart, octEnd]
      );

      const amount = sumRes.rows[0].amount;
      const billableDays = sumRes.rows[0].billable_days;

      // Make 7 invoices PAID (Cash/UPI), 3 invoices ISSUED (Unpaid)
      const isPaid = i < 7;
      const status = isPaid ? 'PAID' : 'ISSUED';
      const paymentType = isPaid ? (i % 2 === 0 ? 'UPI' : 'CASH') : null;
      const paidAt = isPaid ? '2026-11-03T10:00:00Z' : null;

      await client.query(
        `INSERT INTO customer_invoices (id, user_id, customer_id, billing_period_start, billing_period_end, billable_days, amount, status, payment_type, due_date, paid_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, '2026-11-05', $10, now(), now())`,
        [crypto.randomUUID(), userId, c.id, octStart, octEnd, billableDays, amount, status, paymentType, paidAt]
      );
    }

    // Supplier 1 Invoice (Balaji - 31 days * 6L * 44 = 8184.00, Paid via UPI)
    const s1OctSum = (31 * 6 * 44).toFixed(2); // 8184.00
    await client.query(
      `INSERT INTO supplier_invoices (id, user_id, supplier_id, billing_period_start, billing_period_end, billable_days, amount, cow_amount, buffalo_amount, status, payment_type, due_date, paid_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 31, $6, $6, '0.00', 'PAID', 'UPI', '2026-11-05', '2026-11-02T11:00:00Z', now(), now())`,
      [crypto.randomUUID(), userId, s1Id, octStart, octEnd, s1OctSum]
    );

    // Supplier 2 Invoice (Gowda - Cow: 31*4*45=5580.00, Buffalo: 31*4.5*52=7254.00, Total: 12834.00, ISSUED / Unpaid)
    const s2CowSum = (31 * 4 * 45).toFixed(2); // 5580.00
    const s2BufSum = (31 * 4.5 * 52).toFixed(2); // 7254.00
    const s2Total = (parseFloat(s2CowSum) + parseFloat(s2BufSum)).toFixed(2); // 12834.00

    await client.query(
      `INSERT INTO supplier_invoices (id, user_id, supplier_id, billing_period_start, billing_period_end, billable_days, amount, cow_amount, buffalo_amount, status, payment_type, due_date, paid_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 31, $6, $7, $8, 'ISSUED', null, '2026-11-05', null, now(), now())`,
      [crypto.randomUUID(), userId, s2Id, octStart, octEnd, s2Total, s2CowSum, s2BufSum]
    );

    await client.query('COMMIT');
    console.log('✅ Demo account & data seeding successfully completed!');
    console.log(`Demo Email: ${demoEmail}`);
    console.log(`Demo Password: ${demoPasswordPlain}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error during seeding:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(() => process.exit(1));
