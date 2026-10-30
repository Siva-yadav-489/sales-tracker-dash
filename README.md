# Milkkaatha (Milk Vendor Sales Tracker)

A production Next.js application designed specifically for daily milk vendors who procure milk from farmers/suppliers and manage doorstep home deliveries to customers.

---

## Key Highlights

- **Daily Bookkeeping**: Fast, 1-click delivery and purchase logging with inline quantity overrides.
- **Morning & Evening Shifts**: Distinct shift scheduling and filtering for delivery routes.
- **Multi-Milk Type Support**: Native support for Cow Milk and Buffalo Milk pricing and subscriptions.
- **Source of Truth Architecture**: Daily delivery and purchase records are the immutable source of truth; invoices and statistics are derived directly from actual activity.
- **Auditable Billing**: Itemized monthly customer invoices and supplier settlement bills with PDF generation and Cash/UPI payment tracking.
- **Mid-Month Early Departure Handling**: Instant settlement invoice generation when deactivating a customer or supplier before month-end.
- **Business Intelligence**: Real-time sales, procurement costs, gross profit, and unsold milk stock reconciliation.
- **Mobile-First UX**: Responsive touch-friendly design built for daily use on mobile phones during delivery rounds.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Actions, React Server Components)
- **UI Library**: React 19, Tailwind CSS 4, shadcn/ui
- **Data Table**: TanStack Table v8
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Language**: TypeScript 5
- **Testing**: Vitest

---

## Application Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── signin/             # Business owner sign-in
│   │   └── signup/             # Owner registration
│   ├── dashboard/              # Today's KPIs, shift breakdown, recent status
│   ├── daily-tracker/          # Core daily operations: customer & supplier logs
│   ├── customers/              # Customer directory & individual profiles
│   ├── suppliers/              # Supplier directory & individual profiles
│   ├── billing/                # Customer & supplier monthly invoicing
│   │   ├── customers/[id]      # Itemized customer invoice view & PDF
│   │   └── suppliers/[id]      # Itemized supplier invoice view & PDF
│   └── statistics/             # Sales, procurement, profit & volume analytics
├── components/                 # Reusable UI & business domain components
├── db/                         # Drizzle schema definitions & DB client
└── lib/                        # Business logic, query caching, formatting, auth
```

---

## Getting Started

### Prerequisites

- Node.js (v20+ recommended)
- pnpm (`corepack enable pnpm`)
- PostgreSQL database instance

### 1. Environment Setup

Create a `.env` file in the project root:

```env
NEON_DATABASE_URL=postgresql://user:password@localhost:5432/milktracker
SESSION_SECRET=your-random-32-character-secret-key
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Database Migrations

Apply the database schema:

```bash
pnpm drizzle-kit push
```

### 4. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Quality & Testing

Run the test suite:

```bash
pnpm test
```

Run TypeScript compilation check:

```bash
pnpm tsc --noEmit
```

---

## Documentation

Comprehensive architectural and domain documentation is maintained under the [`docs/`](./docs) directory:

- [Features Documentation](./docs/features.md) — Comprehensive guide to all application capabilities.
- [Business Rules](./docs/business-rules.md) — Authoritative business rules for deliveries, pricing, and billing.
- [Database Design](./docs/database.md) — Entity relationships, schemas, and database constraints.
- [Architecture Decisions](./docs/decisions.md) — Architectural decision records (ADRs).
- [Implementation Plan](./docs/implementation-plan.md) — Phase-by-phase implementation status.
