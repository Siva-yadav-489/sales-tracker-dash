ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "brand_name" varchar(200);--> statement-breakpoint
DROP INDEX IF EXISTS "users_single_owner_unique";--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_invoices" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "customers" ADD CONSTRAINT "customers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "customer_invoices" ADD CONSTRAINT "customer_invoices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "supplier_invoices" ADD CONSTRAINT "supplier_invoices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customers_user_id_idx" ON "customers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "suppliers_user_id_idx" ON "suppliers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_invoices_user_id_idx" ON "customer_invoices" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "supplier_invoices_user_id_idx" ON "supplier_invoices" USING btree ("user_id");

