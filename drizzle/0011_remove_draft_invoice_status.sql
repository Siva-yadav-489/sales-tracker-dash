UPDATE "customer_invoices" SET "status" = 'ISSUED' WHERE "status" = 'DRAFT';--> statement-breakpoint
UPDATE "supplier_invoices" SET "status" = 'ISSUED' WHERE "status" = 'DRAFT';--> statement-breakpoint
ALTER TABLE "customer_invoices" ALTER COLUMN "status" SET DEFAULT 'ISSUED';--> statement-breakpoint
ALTER TABLE "supplier_invoices" ALTER COLUMN "status" SET DEFAULT 'ISSUED';--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "customer_invoices_billing_period_unique" ON "customer_invoices" ("customer_id", "billing_period_start", "billing_period_end");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "supplier_invoices_billing_period_unique" ON "supplier_invoices" ("supplier_id", "billing_period_start", "billing_period_end");
