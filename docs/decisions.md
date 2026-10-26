# Architecture Decisions

## ADR-001: Daily records are the source of truth

Deliveries and purchases represent actual business activity.

Invoices and statistics are derived strictly from these records.

Reason:
- Auditability
- Accurate statistics
- Historical price preservation
- Reconcilable dispute resolution

---

## ADR-002: Customer and supplier subscriptions are separate

Customers and suppliers have different business models (delivery to consumer vs procurement from farmer).

Separate tables provide stronger referential integrity, cleaner validation, and independent rate card lifecycles.

---

## ADR-003: Daily records snapshot unit price

Historical records must retain the price applicable on the business date of delivery or purchase.

Subscription rate modifications apply only to future activity without mutating past records.

---

## ADR-004: No hard deletion of customers/suppliers

Historical billing and delivery records must remain permanently available for financial audit.

Entities are marked `INACTIVE` rather than deleted from the database.

---

## ADR-005: Mid-month deactivation automatically closes subscriptions and supports early settlement

When a customer or supplier leaves mid-month:
1. Open-ended subscriptions are bounded with `endDate = asOfDate`.
2. Billing periods calculate `serviceEnd` from this departure date, enabling prorated invoice generation within the current calendar month.
3. The UI provides an immediate settlement workflow to reconcile and issue an invoice before the party leaves.

---

## ADR-006: Server-side query caching with tag-based invalidation

To eliminate repetitive SQL queries during fast navigation between dashboard, tracker, customer, and billing tabs:
1. Local in-memory caching (`cachedQuery`) holds read-heavy aggregated data with short TTLs.
2. Server Actions invalidate targeted cache tags (`invalidateCacheTag`) upon data mutation (e.g. logging deliveries, modifying status).

---

## ADR-007: Native multi-milk type (Cow & Buffalo) tracking

Milk vendors frequently purchase and deliver both Cow Milk and Buffalo Milk:
1. Daily records and subscriptions explicitly distinguish milk type.
2. Suppliers can maintain separate simultaneous subscriptions for both milk types.
3. Supplier invoices separate Cow Milk and Buffalo Milk subtotals for complete financial transparency.
