# Features Overview

**Milkkaatha** is a production-grade web application built for milk vendors to manage daily milk procurement from farmers/suppliers, daily doorstep deliveries to customers, monthly invoicing, settlement, and business analytics.

---

## 1. Authentication & Security
- **Secure Cookie-Based Sessions**: Server-side authentication verifying encrypted tokens.
- **Protected Routes & Proxy Middleware**: Centralized protection ensuring unauthenticated users cannot access dashboard, billing, or operations.
- **First-Time Setup / Registration**: Controlled registration for the business owner account.
- **Brand Identity**: Reusable branded logo and design system across login, registration, and application pages.
- **Guest / Demo Account**: 1-Click Demo Login card surfaced directly below the login form on `/login`, allowing visitors to immediately access the application with preloaded, fully reconciled data (10 customers, 2 suppliers, matching procurement/sales volumes, October 2026 & November 1–10 daily records, and monthly invoices).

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
- **Operational List View**: Each customer row displays the customer name on the primary line, and their milk subscription type (Cow / Buffalo Milk) along with default daily quantity (e.g. `Cow Milk • 1.00 L`) on the secondary line for rapid identification during delivery operations.
- **Customer Profiles (`/customers/[customerId]`)**:
  - Customer contact information (Name, Phone, Address, Email).
  - Milk Type preference (Cow vs. Buffalo).
  - Shift preference (Morning vs. Evening).
  - **Historical Subscription Timeline**: Displays past and active subscriptions with effective date ranges, daily quantity, and unit price per litre.
  - **Invoices History**: Displays a dedicated Invoices section listing all past and current invoices with billing periods, billable days, total amounts, and payment statuses, with direct links opening the respective billing invoice view.
  - **New Subscription Addition**: Automatically bounds previous subscriptions to prevent overlap and preserves historical pricing.
  - **Deactivation with Settlement**:
    - Calculates unbilled deliveries for the current month.
    - Displays unbilled count, total litres, and outstanding amount.
    - Provides a one-click option to generate a prorated settlement invoice immediately to settle accounts before the customer leaves.
    - Closes active subscriptions with an `endDate` matching departure.

---

## 5. Supplier Directory & Management (`/suppliers`)
- **Supplier Directory Table**: TanStack Table with search, status filtering, time preference filtering, and sorting.
- **Operational List View**: Each supplier row displays the supplier name on the primary line, and their active milk subscription types and contracted default quantities (e.g. `Cow: 10.00 L • Buffalo: 15.00 L`) on the secondary line.
- **Supplier Profiles (`/suppliers/[supplierId]`)**:
  - Supplier details and primary delivery shift.
  - **Dual Milk Subscriptions**: Suppliers can have separate active subscriptions for Cow Milk and Buffalo Milk with distinct rates per litre.
  - **Subscription Management**: Historical rate card tracking without altering historical purchase entries.
  - **Invoices History**: Displays a dedicated Invoices section listing all past and current invoices with billing periods, billable days, total amounts, and payment statuses, with direct links opening the respective billing invoice view.
  - **Deactivation with Settlement**: Instant unbilled purchase calculation with option to generate a settlement invoice on departure.

---

## 6. Billing & Invoicing (`/billing`)
- **Dual Tab Architecture**: Separate tabs for Customer Invoices (Receivables) and Supplier Invoices (Payables).
- **Period Navigation**: Month and year selectors for past and current billing cycles.
- **Audit-Focused Invoice Table**:
  - Displays customer/supplier name and contact info.
  - **Billable Days**: Explicit day count for fast operational audit (replacing raw date ranges).
  - **Total Litres & Amount**: Total milk volume delivered/purchased and billing total.
  - **Paid on**: Displays the exact payment date if settled, or `—` if pending.
  - **Status Badges**: Clear badges (`UNPAID` for issued invoices, `PAID` with payment method, `CANCELLED`).
- **Batch Invoice Generation**:
  - One-click generation for all completed billing periods.
  - Early departure detection: Automatically includes inactive customers and suppliers who left during the month with prorated service periods.
  - Idempotent: Never generates duplicate invoices for the same entity and billing period.
- **Detailed Invoice Views (`/billing/customers/[invoiceId]`, `/billing/suppliers/[invoiceId]`)**:
  - Comprehensive metadata: Invoice ID, billing period, due date (default 5th of next month), billable days, status, and payment date.
  - Complete daily breakdown: Displays all days of the month with delivered quantities, unit price, and subtotal; skipped days are clearly visible and highlighted in red with 0 L and ₹0.00 (ends early only if leaving before month ends).
  - For suppliers: Displays breakdown of Cow Milk amount vs. Buffalo Milk amount.
- **Payment Lifecycle Management**:
  - Status updates: `UNPAID` (`ISSUED`) → `PAID` / `OVERDUE` / `CANCELLED`.
  - Payment method logging: Record payment as **Cash** or **UPI**.
- **Professional Single-Page PDF Generation**:
  - One-click printable PDF formatted to fit strictly on a single page even for 31-day months.
  - Streamlined customer details (Name & Phone Number only, no address or section headers).
  - Streamlined billing info (Due Date & Payment status with date if paid).
  - Data table includes all calendar days with skipped days highlighted in bold red.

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

---

## 9. Data Portability & Backup (`/profile` & `/api/export`)
- **One-Click Full Database Backup**: Export operational data directly from the vendor's Profile page.
- **Structured CSV Package**: Downloads a single ZIP archive containing clean, RFC-4180 compliant CSV files:
  - `customers.csv`
  - `suppliers.csv`
  - `customer_subscriptions.csv`
  - `supplier_subscriptions.csv`
  - `deliveries.csv`
  - `purchases.csv`
  - `customer_invoices.csv`
  - `supplier_invoices.csv`
  - `customer_invoice_items.csv`
  - `supplier_invoice_items.csv`
- **Offline Resilience & Accounting Integration**: Compatible with Microsoft Excel, Google Sheets, Tally, or external ledger software for audit compliance and disaster recovery.

---

## 10. Progressive Web App (PWA)
- **Installable Native Experience**:
  - Full Web App Manifest (`/manifest.webmanifest`) powered by Next.js App Router metadata API (`src/app/manifest.ts`).
  - Standalone display mode with custom theme colors (`#1C693C` emerald green and `#FAFAF7` background).
  - Purpose-specific PWA and browser icons under `public/icons/`:
    - `browser-tab-favicon-32x32.png` (Desktop browser tabs and bookmarks)
    - `apple-touch-icon-180x180.png` (iOS Safari Home Screen launcher)
    - `pwa-launcher-icon-192x192.png` (Android PWA launcher and app shortcuts)
    - `pwa-splash-icon-512x512.png` (PWA splash boot screen and store graphics)
    - Documented in detail in `public/icons/README.md`.
  - Home screen installation on Android (Chrome), iOS Safari, and Desktop Chrome/Edge.
- **Service Worker & Offline Resilience (`public/sw.js`)**:
  - Automatically registered via client component (`ServiceWorkerRegister`).
  - Cache-first strategy for static assets, Next.js script bundles, stylesheets, and app icons.
  - Network-first strategy for business data pages (`/daily-tracker`, `/customers`, `/billing`) with cached offline fallback to ensure delivery operations are never interrupted by intermittent network drops.
  - Native touch and viewport configuration (`viewportFit: cover`, `maximumScale: 1`).
