# Implementation Plan

## Phase 1 - Project Inspection

Inspect:

- package.json
- existing app directory
- existing database setup
- existing configuration

Do not modify application code yet.

---

## Phase 2 - Database Foundation

Implement:

- database connection
- Drizzle configuration
- enums
- customers
- suppliers
- subscriptions
- deliveries
- purchases
- invoices
- invoice items
- indexes
- constraints
- relations

Generate migration.

---

## Phase 3 - Customer Management

Implement:

- customer list
- search
- filtering
- sorting
- pagination
- add customer
- edit customer
- activate/deactivate

---

## Phase 4 - Supplier Management

Implement same capabilities for suppliers.

---

## Phase 5 - Daily Tracker

Implement:

- date selector
- customer tracker
- supplier tracker
- delivered action
- skipped action
- quantity override
- daily upsert
- status display

---

## Phase 6 - Billing

Implement:

- customer invoice generation
- supplier invoice generation
- invoice item generation
- monthly filtering
- invoice detail
- payment status
- early termination handling

Invoice generation must be idempotent.

---

## Phase 7 - Statistics

Implement:

- customer statistics
- supplier statistics
- combined statistics
- daily aggregation
- monthly aggregation
- profit
- purchased quantity
- sold quantity
- unsold booked quantity

---

## Phase 8 - Validation

Test:

- duplicate daily delivery prevention
- duplicate daily purchase prevention
- quantity overrides
- skipped deliveries
- price changes
- subscription changes
- early termination
- invoice generation
- invoice regeneration
- month filtering
- inactive customers
- inactive suppliers
- statistics calculations

---

## Phase 9 - Production Hardening

Review:

- authorization
- validation
- error handling
- transactions
- indexes
- database constraints
- loading states
- empty states
- accessibility
- mobile layout
