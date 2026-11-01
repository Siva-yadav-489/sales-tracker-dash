# Database Design

## Entity Relationship

```
User (Authentication & RBAC)

Customer
├── CustomerSubscription
├── Delivery (Locked when covered by generated invoice)
└── CustomerInvoice (Calculated directly from deliveries)

Supplier
├── SupplierSubscription (Cow & Buffalo)
├── Purchase (Cow & Buffalo; Locked when covered by generated invoice)
└── SupplierInvoice (Calculated directly from purchases)
```

---

## users

- `id`: uuid, primary key
- `email`: text, unique, not null
- `passwordHash`: text, not null
- `name`: text, not null
- `brandName`: varchar(200), optional / required on signup
- `role`: text (e.g. "OWNER"), not null
- `createdAt`: timestamp with time zone, default now
- `updatedAt`: timestamp with time zone, default now

---

## customers

- `id`: uuid, primary key
- `userId`: uuid, foreign key -> `users.id`, not null (multi-tenant boundary)
- `name`: text, not null
- `email`: text, optional
- `phone`: text, optional
- `address`: text, optional
- `milkType`: text enum (`COW` | `BUFFALO`), default `COW`, not null
- `timePreference`: text enum (`MORNING` | `EVENING`), default `EVENING`, not null
- `status`: text enum (`ACTIVE` | `INACTIVE`), default `ACTIVE`, not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

---

## suppliers

- `id`: uuid, primary key
- `userId`: uuid, foreign key -> `users.id`, not null (multi-tenant boundary)
- `name`: text, not null
- `email`: text, optional
- `phone`: text, optional
- `address`: text, optional
- `timePreference`: text enum (`MORNING` | `EVENING`), default `MORNING`, not null
- `status`: text enum (`ACTIVE` | `INACTIVE`), default `ACTIVE`, not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

---

## customer_subscriptions

- `id`: uuid, primary key
- `customerId`: uuid, foreign key -> `customers.id`, not null
- `startDate`: date (string), not null
- `endDate`: date (string), optional
- `costPerLitre`: numeric(10, 2), not null
- `defaultQuantity`: numeric(10, 2), not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Check constraint: `startDate <= endDate` (when endDate is not null).

---

## supplier_subscriptions

- `id`: uuid, primary key
- `supplierId`: uuid, foreign key -> `suppliers.id`, not null
- `milkType`: text enum (`COW` | `BUFFALO`), default `COW`, not null
- `startDate`: date (string), not null
- `endDate`: date (string), optional
- `costPerLitre`: numeric(10, 2), not null
- `defaultQuantity`: numeric(10, 2), not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Check constraint: `startDate <= endDate` (when endDate is not null).

---

## deliveries

- `id`: uuid, primary key
- `customerId`: uuid, foreign key -> `customers.id`, not null
- `subscriptionId`: uuid, foreign key -> `customer_subscriptions.id`, not null
- `deliveryDate`: date (string), not null
- `quantity`: numeric(10, 2), not null
- `unitPrice`: numeric(10, 2), not null
- `milkType`: text enum (`COW` | `BUFFALO`), default `COW`, not null
- `status`: text enum (`DELIVERED` | `SKIPPED` | `CANCELLED`), not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(customerId, deliveryDate)`

---

## purchases

- `id`: uuid, primary key
- `supplierId`: uuid, foreign key -> `suppliers.id`, not null
- `subscriptionId`: uuid, foreign key -> `supplier_subscriptions.id`, not null
- `purchaseDate`: date (string), not null
- `quantity`: numeric(10, 2), not null
- `unitPrice`: numeric(10, 2), not null
- `milkType`: text enum (`COW` | `BUFFALO`), default `COW`, not null
- `status`: text enum (`PURCHASED` | `SKIPPED` | `CANCELLED`), not null
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(supplierId, purchaseDate, milkType)`

---

## customer_invoices

- `id`: uuid, primary key
- `customerId`: uuid, foreign key -> `customers.id`, not null
- `userId`: uuid, foreign key -> `users.id`, not null (multi-tenant boundary)
- `billingPeriodStart`: date, not null
- `billingPeriodEnd`: date, not null
- `billableDays`: integer, not null
- `amount`: numeric(14, 2), not null
- `status`: text enum (`ISSUED` | `PAID` | `OVERDUE` | `CANCELLED`), not null
- `paymentType`: text enum (`CASH` | `UPI`), optional
- `dueDate`: date, optional
- `paidAt`: timestamp with time zone, optional
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(customerId, billingPeriodStart, billingPeriodEnd)`

---

## supplier_invoices

- `id`: uuid, primary key
- `supplierId`: uuid, foreign key -> `suppliers.id`, not null
- `userId`: uuid, foreign key -> `users.id`, not null (multi-tenant boundary)
- `billingPeriodStart`: date, not null
- `billingPeriodEnd`: date, not null
- `billableDays`: integer, not null
- `amount`: numeric(14, 2), not null
- `cowAmount`: numeric(14, 2), default 0, not null
- `buffaloAmount`: numeric(14, 2), default 0, not null
- `status`: text enum (`ISSUED` | `PAID` | `OVERDUE` | `CANCELLED`), not null
- `paymentType`: text enum (`CASH` | `UPI`), optional
- `dueDate`: date, optional
- `paidAt`: timestamp with time zone, optional
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(supplierId, billingPeriodStart, billingPeriodEnd)`
