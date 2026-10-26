# Business Rules

## Customer Delivery

A customer can have one delivery record per business date.

A delivery can be:

- delivered
- skipped
- cancelled

Skipped deliveries are not billed.

Delivered quantity is the actual quantity delivered that day.

The subscription default quantity is only the default used by the daily tracker.

Editing today's quantity creates a one-day override and does not change the subscription default.

Deliveries also store the specific milk type (`COW` | `BUFFALO`).

---

## Supplier Purchase

A supplier can have purchase records per business date per milk type.

A purchase can be:

- purchased
- skipped
- cancelled

Purchase quantity is the actual quantity purchased that day.

Suppliers can supply both Cow Milk and Buffalo Milk on the same day if they hold subscriptions for both types.

---

## Delivery Shifts & Time Preferences

Customers and suppliers can specify a primary delivery shift:

- `MORNING`
- `EVENING`

The Daily Tracker and Dashboard allow filtering by shift to assist vendors during specific route runs.

---

## Pricing

Each daily delivery stores the unit price applicable on that date.

Each daily purchase stores the supplier purchase price applicable on that date.

Historical records must not depend on current subscription pricing.

---

## Customer Invoice

Customer invoice amounts are derived directly from actual delivered records.

Skipped days are excluded.

Formula:
```
SUM(delivery.quantity × delivery.unitPrice)
```

Invoices include itemized daily records containing serviceDate, quantity, unit price, and subtotal.

---

## Supplier Invoice

Supplier invoice amounts are derived directly from actual purchased records.

Skipped days are excluded.

Formula:
```
SUM(purchase.quantity × purchase.unitPrice)
```

Invoices track separate breakdown amounts for `cowAmount` and `buffaloAmount`.

---

## Early Leaving & Mid-Month Deactivation

When a customer or supplier leaves before the calendar billing period ends:

1. **Subscription Closure**: Any open or active subscription is automatically closed with `endDate = asOfDate`.
2. **Service Period**: `servicePeriodEnd` is set to the departure date (or the date of the last delivery/purchase).
3. **Proration**: `isProrated` is marked `true`.
4. **Idempotent Billing**: Billed strictly on actual recorded deliveries/purchases during the active service period.
5. **Instant Settlement**: Vendors can generate an immediate settlement invoice during the deactivation flow to reconcile accounts before departure.

---

## Invoice Lifecycle & Payments

Invoice statuses progress through:

- `DRAFT`: Generated draft before being finalized.
- `ISSUED`: Finalized and presented to customer/supplier.
- `PAID`: Payment received or disbursed.
- `OVERDUE`: Past due date without settlement.
- `CANCELLED`: Voided invoice.

Payment methods recorded on settlement:
- `CASH`
- `UPI`

---

## Statistics & Stock Reconciliation

- **Gross Sales**: `SUM(delivery.quantity × delivery.unitPrice)`
- **Gross Purchases**: `SUM(purchase.quantity × purchase.unitPrice)`
- **Sold Volume**: `SUM(delivery.quantity)`
- **Purchased Volume**: `SUM(purchase.quantity)`
- **Gross Profit**: `sales - purchases`
- **Unsold Booked Stock**: `purchased quantity - sold quantity`
