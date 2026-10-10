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

Editing today's quantity does not change the subscription default.

---

## Supplier Purchase

A supplier can have one purchase record per business date.

A purchase can be:

- purchased
- skipped
- cancelled

Purchase quantity is the actual quantity purchased that day.

---

## Pricing

Each daily delivery stores the unit price applicable on that date.

Each daily purchase stores the supplier purchase price applicable on that date.

Historical records must not depend on the current subscription price.

---

## Customer Invoice

Invoice amount is based on actual delivered quantities.

Skipped days are excluded.

Formula:

quantity × unitPrice

---

## Supplier Invoice

Invoice amount is based on actual purchased quantities.

Formula:

quantity × unitPrice

---

## Early Leaving

If a customer leaves before the normal billing period ends:

servicePeriodEnd = leaving date

isProrated = true

Invoice is based on actual delivered records.

Do not simply calculate:

monthlyAmount / daysInMonth × serviceDays

unless the business later explicitly changes to a fixed monthly subscription model.

---

## Statistics

Sales:

SUM(delivery.quantity × delivery.unitPrice)

Purchases:

SUM(purchase.quantity × purchase.unitPrice)

Sold quantity:

SUM(delivery.quantity)

Purchased quantity:

SUM(purchase.quantity)

Gross profit:

sales - purchases

Unsold booked quantity:

purchased quantity - sold quantity
