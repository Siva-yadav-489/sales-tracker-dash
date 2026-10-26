# Features Overview

**Milkkaatha** is a production-grade web application built for milk vendors to manage daily milk procurement from farmers/suppliers, daily doorstep deliveries to customers, monthly invoicing, settlement, and business analytics.

---

## 1. Authentication & Security
- **Secure Cookie-Based Sessions**: Server-side authentication verifying encrypted tokens.
- **Protected Routes & Proxy Middleware**: Centralized protection ensuring unauthenticated users cannot access dashboard, billing, or operations.
- **First-Time Setup / Registration**: Controlled registration for the business owner account.
- **Brand Identity**: Reusable branded logo and design system across login, registration, and application pages.

---

## 2. Dashboard (`/dashboard`)
- **Real-Time Daily KPIs**:
  - Today's Deliveries (Litres & Revenue)
  - Today's Purchases (Litres & Procurement Cost)
  - Estimated Gross Profit for the day
  - Booked / Unsold Stock (difference between procured and delivered quantity)
  - Active Customer & Supplier counts
- **Shift Filtering**: Toggle between Morning and Evening milk delivery shifts.
- **Quick Status Overview**: Shows pending deliveries, completed drop-offs, and procurement progress for the current day.

---

## 3. Daily Tracker (`/daily-tracker`)
- **Default Landing Page**: Immediate access to daily business bookkeeping upon login.
- **Date Picker**: Flexible date navigation with quick "Today" shortcut.
- **Customer Tracker**:
  - View all active customers scheduled for the selected date.
  - Displays customer name, subscription milk type (Cow/Buffalo), default quantity, and today's logged quantity.
  - One-click actions: **Delivered**, **Skipped**, or **Edit Quantity**.
  - One-day quantity overrides that do not alter the customer's permanent subscription.
  - Undo capability to reset a record back to pending if logged by mistake.
- **Supplier Tracker**:
  - View all active milk suppliers and their contracted supply quantities.
  - One-click actions: **Purchased**, **Skipped**, or **Edit Quantity**.
  - Multi-milk support: Track Cow and Buffalo milk procurement separately for suppliers with dual subscriptions.
- **Idempotent Upsert Semantics**: Database unique constraints ensure duplicate daily records are impossible.

---

## 4. Customer Directory & Management (`/customers`)
- **Interactive Directory Table**: Built with TanStack Table featuring search, status filter (Active/Inactive), shift preference filter (Morning/Evening), sorting, and pagination.
- **Customer Profiles (`/customers/[customerId]`)**:
  - Customer contact information (Name, Phone, Address, Email).
  - Milk Type preference (Cow vs. Buffalo).
  - Shift preference (Morning vs. Evening).
  - **Historical Subscription Timeline**: Displays past and active subscriptions with effective date ranges, daily quantity, and unit price per litre.
  - **New Subscription Addition**: Automatically bounds previous subscriptions to prevent overlap and preserves historical pricing.
  - **Deactivation with Settlement**:
    - Calculates unbilled deliveries for the current month.
    - Displays unbilled count, total litres, and outstanding amount.
    - Provides a one-click option to generate a prorated settlement invoice immediately to settle accounts before the customer leaves.
    - Closes active subscriptions with an `endDate` matching departure.

---

## 5. Supplier Directory & Management (`/suppliers`)
- **Supplier Directory Table**: TanStack Table with search, status filtering, time preference filtering, and sorting.
- **Supplier Profiles (`/suppliers/[supplierId]`)**:
  - Supplier details and primary delivery shift.
  - **Dual Milk Subscriptions**: Suppliers can have separate active subscriptions for Cow Milk and Buffalo Milk with distinct rates per litre.
  - **Subscription Management**: Historical rate card tracking without altering historical purchase entries.
  - **Deactivation with Settlement**: Instant unbilled purchase calculation with option to generate a settlement invoice on departure.

---

## 6. Billing & Invoicing (`/billing`)
- **Dual Tab Architecture**: Separate tabs for Customer Invoices (Receivables) and Supplier Invoices (Payables).
- **Period Navigation**: Month and year selectors for past and current billing cycles.
- **Batch Invoice Generation**:
  - One-click generation for all completed billing periods.
  - Early departure detection: Automatically includes inactive customers and suppliers who left during the month with prorated service periods.
  - Idempotent: Never generates duplicate invoices for the same entity and billing period.
- **Detailed Invoice Views (`/billing/customers/[invoiceId]`, `/billing/suppliers/[invoiceId]`)**:
  - Comprehensive metadata: Invoice ID, billing period, service period, billable days, status, and payment date.
  - Itemized daily record breakdown: Service date, quantity (L), unit price (₹/L), and subtotal.
  - For suppliers: Displays breakdown of Cow Milk amount vs. Buffalo Milk amount.
- **Payment Lifecycle Management**:
  - Status updates: `DRAFT` → `ISSUED` → `PAID` / `OVERDUE` / `CANCELLED`.
  - Payment method logging: Record payment as **Cash** or **UPI**.
- **Professional PDF Generation**:
  - One-click printable PDF view with clean vendor styling, customer/supplier details, breakdown tables, and totals.

---

## 7. Statistics & Analytics (`/statistics` / `/reports`)
- **Custom Date Range Filtering**: Preset or custom date selectors.
- **Comprehensive Business Metrics**:
  - Total milk sold vs. total milk purchased (in Litres).
  - Total sales revenue vs. procurement expenditure.
  - Gross profit and profit margin calculation.
  - Unsold/booked stock reconciliation.
- **Categorical Breakdown**: Cow Milk vs. Buffalo Milk sales and procurement volumes.
- **Performance Rankings**: Top customers by revenue and top suppliers by volume.
- **Daily Performance Table**: Day-by-day audit of milk sales, procurement, and daily margins.

---

## 8. Architecture & Performance
- **Tag-Based In-Memory Caching**: Implements localized query caching (`cachedQuery` / `invalidateCacheTag`) to avoid duplicate SQL queries on rapid page navigation.
- **Zero-Flicker Transitions**: Optimized Next.js route transitions and removed aggressive background prefetching to ensure smooth UI performance on both mobile and desktop.
- **Mobile-First Responsive Layout**: Bottom navigation bar with equal-width touch targets tailored for mobile use on delivery routes.
- **Safe Currency & Quantity Arithmetic**: All monetary and volume values use PostgreSQL numeric/decimal types and strict parsing to avoid JavaScript floating-point rounding errors.
