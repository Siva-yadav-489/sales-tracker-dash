# Architecture Decisions

## ADR-001: Daily records are the source of truth

Deliveries and purchases represent actual business activity.

Invoices are generated from these records.

Reason:

- auditability
- accurate statistics
- historical price preservation
- easier correction

---

## ADR-002: Customer and supplier subscriptions are separate

Customers and suppliers have different business relationships.

Separate tables provide stronger referential integrity and clearer business logic.

---

## ADR-003: Daily records snapshot unit price

Historical records must not change when subscription pricing changes.

---

## ADR-004: No hard deletion of customers/suppliers

Historical billing and transaction records must remain intact.
