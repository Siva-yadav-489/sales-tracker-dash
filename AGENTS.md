# Milk Vendor Sales Tracker

## Project Overview

This is a real-world Next.js application for milk vendors who:

1. Purchase milk from suppliers/farmers every day.
2. Sell milk to customers through daily home delivery.
3. Need to track daily customer deliveries.
4. Need to track daily supplier purchases.
5. Need monthly customer invoices.
6. Need monthly supplier invoices.
7. Need statistics for sales, purchases, profit and unsold stock.

The application is intended for real-world production use, not as a demo or portfolio project.

---

# Technology

Current project:

- Next.js 16.3.5
- React 19.2.8
- TypeScript 5
- Tailwind CSS 4
- pnpm
- PostgreSQL
- Drizzle ORM
- shadcn/ui
- TanStack Table

Use the existing project dependencies and conventions where possible.

Do not introduce another ORM or database abstraction.

---

# Core Business Model

There are two sides of the business:

CUSTOMERS

Customer receives milk from the vendor.

Customer:
customer
↓
customer subscription
↓
daily delivery
↓
customer invoice

SUPPLIERS

Supplier/farmer provides milk to the vendor.

Supplier:
supplier
↓
supplier subscription
↓
daily purchase
↓
supplier invoice

---

# Important Architectural Rule

Daily deliveries and purchases are the source of truth for business activity.

Invoices and statistics are derived from daily records.

Do NOT make invoices the source of truth for daily activity.

Do NOT create a separate monthly activity table unless there is a strong architectural reason.

The expected flow is:

Daily records
↓
Invoices
↓
Statistics

---

# Main Database Entities

The initial database consists of:

- customers
- suppliers
- customer_subscriptions
- supplier_subscriptions
- deliveries
- purchases
- customer_invoices
- customer_invoice_items
- supplier_invoices
- supplier_invoice_items

---

# Customers

Fields:

- id
- name
- email (optional)
- phone (required)
- address (required)
- status: active | inactive
- createdAt
- updatedAt

Customers should not normally be hard deleted.

When a customer stops using the service, mark them inactive.

Historical deliveries and invoices must remain available.

---

# Suppliers

Fields:

- id
- name
- email (optional)
- phone (required)
- address (required)
- status: active | inactive
- createdAt
- updatedAt

Suppliers should not normally be hard deleted.

When a supplier stops supplying milk, mark them inactive.

Historical purchases and invoices must remain available.

---

# Customer Subscriptions

Fields:

- id
- customerId
- startDate
- endDate (optional)
- costPerLitre
- defaultQuantity
- createdAt
- updatedAt

A subscription represents the customer's pricing and normal daily quantity for a period.

A customer may have multiple historical subscriptions.

Do not overwrite historical subscription data when price or default quantity changes.

---

# Supplier Subscriptions

Fields:

- id
- supplierId
- startDate
- endDate (optional)
- costPerLitre
- defaultQuantity
- createdAt
- updatedAt

A supplier may have multiple historical subscriptions.

Do not overwrite historical subscription data when pricing changes.

---

# Deliveries

Deliveries represent what actually happened for a customer on a particular day.

Fields:

- id
- customerId
- subscriptionId
- deliveryDate
- quantity
- unitPrice
- status
- createdAt
- updatedAt

Status:

- delivered
- skipped
- cancelled

There should normally be at most one delivery record per customer per date.

Use a database unique constraint:

(customerId, deliveryDate)

Daily tracker operations should use upsert semantics where appropriate.

---

# Important Delivery Rule

The customer's subscription default quantity is NOT the historical delivery quantity.

Example:

Customer default quantity:

1L

But on a particular day the customer requests:

2L

The delivery record for that date should contain:

quantity = 2L

The subscription remains:

defaultQuantity = 1L

This is a one-day override, not a subscription change.

---

# Important Pricing Rule

Deliveries must store unitPrice.

Do not calculate historical invoice prices using the customer's current subscription price.

Example:

August = ₹60/L
September = ₹65/L

August deliveries must retain:

unitPrice = 60

September deliveries must retain:

unitPrice = 65

---

# Purchases

Purchases represent actual milk purchased from suppliers/farmers.

Fields:

- id
- supplierId
- subscriptionId
- purchaseDate
- quantity
- unitPrice
- status
- createdAt
- updatedAt

Status:

- purchased
- skipped
- cancelled

There should normally be at most one purchase record per supplier per date.

Use:

(supplierId, purchaseDate)

as a unique constraint.

---

# Customer Invoices

Fields:

- id
- customerId
- billingPeriodStart
- billingPeriodEnd
- servicePeriodStart
- servicePeriodEnd
- billableDays
- amount
- isProrated
- status
- dueDate
- paidAt
- createdAt
- updatedAt

Invoice status:

- draft
- issued
- paid
- overdue
- cancelled

---

# Supplier Invoices

Fields:

- id
- supplierId
- billingPeriodStart
- billingPeriodEnd
- servicePeriodStart
- servicePeriodEnd
- billableDays
- amount
- isProrated
- status
- dueDate
- paidAt
- createdAt
- updatedAt

---

# Invoice Items

Customer invoice items:

- invoiceId
- deliveryId
- serviceDate
- quantity
- unitPrice
- amount

Supplier invoice items:

- invoiceId
- purchaseId
- serviceDate
- quantity
- unitPrice
- amount

Invoice items are important for auditability.

Do not store only the final invoice amount without retaining the underlying daily records/items.

---

# Billing Rules

Customer invoice amount:

SUM(delivery.quantity \* delivery.unitPrice)

for delivered records within the service period.

Skipped deliveries should not be billed.

Supplier invoice amount:

SUM(purchase.quantity \* purchase.unitPrice)

for purchased records within the service period.

---

# Early Termination

Billing period and service period are intentionally separate.

Example:

Billing period:

September 1 → September 30

Customer leaves:

September 17

Invoice:

billingPeriodStart = September 1
billingPeriodEnd = September 30

servicePeriodStart = September 1
servicePeriodEnd = September 17

isProrated = true

However, billing should still be based on actual delivered quantities rather than simply dividing a monthly price by the number of days.

---

# Daily Tracker

The default application page should be:

/daily-tracker

Daily Tracker should allow the user to select a date.

Customer tracker:

Customer
Default Quantity
Today's Quantity
Status
Actions

Actions:

- Delivered
- Skipped
- Edit quantity

Supplier tracker:

Supplier
Default Quantity
Today's Quantity
Status
Actions

Daily records should be created/updated using upsert behavior.

---

# Customer Management

Route:

/customers

Requirements:

- list customers
- active customers prominently available
- search
- filtering
- sorting
- pagination
- add customer
- edit customer
- activate/deactivate customer

Use TanStack Table with shadcn/ui where appropriate.

---

# Supplier Management

Route:

/suppliers

Requirements:

- list suppliers
- active suppliers prominently available
- search
- filtering
- sorting
- pagination
- add supplier
- edit supplier
- activate/deactivate supplier

Use TanStack Table with shadcn/ui where appropriate.

---

# Billing

Routes:

/billing/customers
/billing/suppliers

Both billing pages should have:

- month selector
- year selector
- invoice table
- invoice status
- amount
- service period
- billing period
- view invoice
- payment status

Customer invoices represent money the vendor receives.

Supplier invoices represent money the vendor pays.

---

# Invoice Generation

Monthly invoices should be generated after a billing period ends.

Current month invoices are incomplete and should not automatically be treated as final invoices.

Exception:

If a customer or supplier leaves during the current month, an invoice can be generated for the completed service period.

Invoice generation must be idempotent.

Never create duplicate invoices for the same entity and billing period.

---

# Statistics

Route:

/statistics

Three sections:

1. Customers
2. Suppliers
3. Combined

Customer statistics can include:

- active customers
- total litres sold
- total sales
- delivered days
- skipped days
- average litres/day
- sales by day
- sales by month
- top customers

Supplier statistics can include:

- active suppliers
- total litres purchased
- total purchase cost
- average purchase price/litre
- purchases by day
- purchases by month
- top suppliers

Combined statistics can include:

- total purchased litres
- total sold litres
- unsold/booked stock
- total purchase cost
- total sales revenue
- gross profit
- average purchase price/litre
- average sales price/litre

Gross profit:

customer sales - supplier purchase cost

Unsold booked stock:

total purchased quantity - total sold quantity

Do not claim this is physical inventory unless inventory adjustments are implemented.

---

# UI Principles

Keep the application simple and operational.

This application will be used for daily bookkeeping.

Prioritize:

- fast daily actions
- clear tables
- minimal clicks
- useful filtering
- mobile-friendly layouts
- desktop-friendly tables
- clear statuses
- confirmation for destructive operations
- loading states
- empty states
- error states
- optimistic UI only where safe

Do not add unnecessary animations or decorative UI.

---

# Data Integrity

Use database constraints where appropriate.

Examples:

- foreign keys
- unique constraints
- not-null constraints
- appropriate indexes

Do not rely only on frontend validation.

Server-side validation is required.

Use transactions when multiple related database records must be changed together.

---

# Money

Money must never be stored as floating point numbers.

Use PostgreSQL numeric/decimal fields.

Use appropriate precision and scale.

---

# Quantities

Milk quantities can be fractional.

Example:

- 0.5 L
- 1 L
- 1.5 L
- 2.25 L

Use numeric/decimal database types.

Do not use JavaScript floating point values as the source of truth for persisted monetary calculations.

---

# Time and Dates

Business records are date-based.

Delivery dates and purchase dates represent local business dates.

Do not accidentally convert business dates through UTC when only a calendar date is required.

Use PostgreSQL date fields for deliveryDate, purchaseDate, startDate and endDate.

---

# Code Quality

Prefer:

- small reusable functions
- server-side business logic
- typed database queries
- explicit validation
- predictable error handling
- reusable table components
- reusable form components

Avoid:

- duplicated business logic
- any
- unnecessary abstractions
- giant components
- client-side database logic
- trusting client input
- hidden business rules inside UI components

---

# Before Making Changes

Before implementing a feature:

1. Inspect the existing repository.
2. Inspect package.json.
3. Inspect existing database setup.
4. Inspect existing app structure.
5. Reuse existing conventions.
6. Do not replace existing architecture unless necessary.

If an important architectural decision is unclear, ask before implementing it.

---

# Implementation Style

Implement production-quality code.

Do not create fake APIs or placeholder business logic unless explicitly requested.

Do not populate the application with fake data unless requested.

Do not rewrite unrelated files.

Keep changes focused.

After implementation:

1. Run type checking.
2. Run lint.
3. Run relevant tests.
4. Run database migration generation when schema changes.
5. Report any commands that could not be run and why.

# Documentation Maintenance

When an implementation changes an established business rule,
database relationship, API contract, or important architectural
decision, update the appropriate documentation under docs/.

Do not update documentation for trivial implementation details.

The following documents should remain authoritative:

docs/database.md
docs/business-rules.md
docs/implementation-plan.md

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
