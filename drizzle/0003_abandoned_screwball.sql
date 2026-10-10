ALTER TABLE "supplier_invoices" ADD COLUMN IF NOT EXISTS "cow_amount" numeric(14, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ADD COLUMN IF NOT EXISTS "buffalo_amount" numeric(14, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_invoice_items" DROP COLUMN IF EXISTS "cow_amount";--> statement-breakpoint
ALTER TABLE "customer_invoice_items" DROP COLUMN IF EXISTS "buffalo_amount";
