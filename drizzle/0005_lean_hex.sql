DO $$ BEGIN
  CREATE TYPE "public"."payment_type" AS ENUM('CASH', 'UPI');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."time_preference" AS ENUM('MORNING', 'EVENING');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "time_preference" "time_preference" DEFAULT 'EVENING' NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_invoices" ADD COLUMN IF NOT EXISTS "payment_type" "payment_type" DEFAULT 'CASH' NOT NULL;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ADD COLUMN IF NOT EXISTS "payment_type" "payment_type" DEFAULT 'CASH' NOT NULL;