# Database Design

## Entity Relationship

```
User (Authentication & RBAC)

Customer
├── CustomerSubscription
├── Delivery
└── CustomerInvoiceItem
    └── CustomerInvoice

Supplier
├── SupplierSubscription (Cow & Buffalo)
├── Purchase (Cow & Buffalo)
└── SupplierInvoiceItem
    └── SupplierInvoice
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
- `phone`: text, not null
- `address`: text, not null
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
- `phone`: text, not null
- `address`: text, not null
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
- `servicePeriodStart`: date, not null
- `servicePeriodEnd`: date, not null
- `billableDays`: integer, not null
- `amount`: numeric(14, 2), not null
- `isProrated`: boolean, default false, not null
- `status`: text enum (`DRAFT` | `ISSUED` | `PAID` | `OVERDUE` | `CANCELLED`), not null
- `paymentType`: text enum (`CASH` | `UPI`), optional
- `dueDate`: date, optional
- `paidAt`: timestamp with time zone, optional
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(customerId, billingPeriodStart, billingPeriodEnd)`

---

## customer_invoice_items

- `id`: uuid, primary key
- `invoiceId`: uuid, foreign key -> `customer_invoices.id`, not null
- `deliveryId`: uuid, foreign key -> `deliveries.id`, not null
- `serviceDate`: date, not null
- `quantity`: numeric(10, 2), not null
- `unitPrice`: numeric(10, 2), not null
- `amount`: numeric(14, 2), not null

---

## supplier_invoices

- `id`: uuid, primary key
- `supplierId`: uuid, foreign key -> `suppliers.id`, not null
- `userId`: uuid, foreign key -> `users.id`, not null (multi-tenant boundary)
- `billingPeriodStart`: date, not null
- `billingPeriodEnd`: date, not null
- `servicePeriodStart`: date, not null
- `servicePeriodEnd`: date, not null
- `billableDays`: integer, not null
- `amount`: numeric(14, 2), not null
- `cowAmount`: numeric(14, 2), default 0, not null
- `buffaloAmount`: numeric(14, 2), default 0, not null
- `isProrated`: boolean, default false, not null
- `status`: text enum (`DRAFT` | `ISSUED` | `PAID` | `OVERDUE` | `CANCELLED`), not null
- `paymentType`: text enum (`CASH` | `UPI`), optional
- `dueDate`: date, optional
- `paidAt`: timestamp with time zone, optional
- `createdAt`: timestamp with time zone
- `updatedAt`: timestamp with time zone

Unique Index: `(supplierId, billingPeriodStart, billingPeriodEnd)`

---

## supplier_invoice_items

- `id`: uuid, primary key
- `invoiceId`: uuid, foreign key -> `supplier_invoices.id`, not null
- `purchaseId`: uuid, foreign key -> `purchases.id`, not null
- `serviceDate`: date, not null
- `quantity`: numeric(10, 2), not null
- `unitPrice`: numeric(10, 2), not null
- `amount`: numeric(14, 2), not null
