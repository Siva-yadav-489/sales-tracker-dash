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

## Invoices & Daily Records Source of Truth

Daily records (`deliveries` and `purchases`) are the authoritative source of truth for all business activity:

- Every delivery and purchase row recorded for a billing month is displayed in invoice views and generated PDFs with its appropriate status (`DELIVERED`/`PURCHASED`, `SKIPPED`, `CANCELLED`).
- Billing periods directly define invoice periods; separate service period and prorated columns are removed.
- Skipped and cancelled days are not billed (`quantity = 0`, `amount = 0`, and excluded from billable days).
- For suppliers providing multiple milk types (Cow and Buffalo), records on the same day are displayed with their respective milk types.

### Mid-Month Joining & Leaving Exception

- **Joining mid-month**: When a party joins mid-month (e.g. Ram joins on 5th October), they do not have invoice item rows for earlier dates (1st–4th Oct). The invoice begins displaying rows from their joining date.
- **Leaving mid-month**: When a party leaves mid-month (e.g. Ram leaves on 25th October), they do not have invoice item rows for dates after departure (26th–31st Oct). The invoice ends on their departure date.
- **Active period coverage**: For all dates within the party's active window, all daily records are shown with their status (Delivered, Purchased, Skipped, Cancelled).

### Complete Daily Records Requirement Before Invoicing

- Invoices must not be generated if there are unmarked/unrecorded daily tracker days in that billing period.
- Active customers and active suppliers must have all calendar days within their active subscription windows marked in the Daily Tracker (as Delivered/Purchased or Skipped) before generating monthly invoices.
- If unrecorded days are detected, invoice generation is blocked and vendors are provided direct navigation to the Daily Tracker on the earliest missing date.
- Both customer receivables and supplier payables are generated concurrently for a completed billing period once daily records are fully recorded.

---

## Early Leaving & Mid-Month Deactivation

When a customer or supplier leaves before the calendar billing period ends:

1. **Subscription Closure**: Any open or active subscription is automatically closed with `endDate = asOfDate`.
2. **Actuals-Based Billing**: Billed strictly on actual recorded deliveries/purchases during the active window.
3. **Instant Settlement**: Vendors can generate an immediate settlement invoice during the deactivation flow to reconcile accounts before departure.

---

## Invoice Lifecycle & Payments

Invoice statuses progress through:

- `ISSUED`: Generated and ready / presented to customer/supplier (default status upon generation).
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
