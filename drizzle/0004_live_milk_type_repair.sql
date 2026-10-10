DO $$ BEGIN
  CREATE TYPE "public"."milk_type" AS ENUM('COW', 'BUFFALO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "milk_type" "milk_type" DEFAULT 'COW' NOT NULL;--> statement-breakpoint
ALTER TABLE "deliveries" ADD COLUMN IF NOT EXISTS "milk_type" "milk_type" DEFAULT 'COW' NOT NULL;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "milk_type" "milk_type" DEFAULT 'COW' NOT NULL;--> statement-breakpoint
ALTER TABLE "supplier_subscriptions" ADD COLUMN IF NOT EXISTS "milk_type" "milk_type" DEFAULT 'COW' NOT NULL;--> statement-breakpoint
DROP INDEX IF EXISTS "purchases_supplier_date_unique";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "purchases_supplier_date_type_unique" ON "purchases" USING btree ("supplier_id", "purchase_date", "milk_type");--> statement-breakpoint
DROP INDEX IF EXISTS "supplier_subscriptions_supplier_start_idx";--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "supplier_subscriptions_supplier_start_idx" ON "supplier_subscriptions" USING btree ("supplier_id", "milk_type", "start_date");
