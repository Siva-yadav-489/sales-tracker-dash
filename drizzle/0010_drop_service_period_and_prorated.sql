ALTER TABLE "customer_invoices" DROP CONSTRAINT IF EXISTS "customer_invoices_service_period_check";--> statement-breakpoint
ALTER TABLE "supplier_invoices" DROP CONSTRAINT IF EXISTS "supplier_invoices_service_period_check";--> statement-breakpoint
ALTER TABLE "customer_invoices" DROP COLUMN IF EXISTS "service_period_start";--> statement-breakpoint
ALTER TABLE "customer_invoices" DROP COLUMN IF EXISTS "service_period_end";--> statement-breakpoint
ALTER TABLE "customer_invoices" DROP COLUMN IF EXISTS "is_prorated";--> statement-breakpoint
ALTER TABLE "supplier_invoices" DROP COLUMN IF EXISTS "service_period_start";--> statement-breakpoint
ALTER TABLE "supplier_invoices" DROP COLUMN IF EXISTS "service_period_end";--> statement-breakpoint
ALTER TABLE "supplier_invoices" DROP COLUMN IF EXISTS "is_prorated";

