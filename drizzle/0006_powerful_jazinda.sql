ALTER TABLE "customer_invoices" ALTER COLUMN "payment_type" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "customer_invoices" ALTER COLUMN "payment_type" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ALTER COLUMN "payment_type" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ALTER COLUMN "payment_type" DROP NOT NULL;--> statement-breakpoint
UPDATE "customer_invoices" SET "payment_type" = NULL WHERE "status" != 'PAID';--> statement-breakpoint
UPDATE "supplier_invoices" SET "payment_type" = NULL WHERE "status" != 'PAID';