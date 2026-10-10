CREATE TYPE "public"."delivery_status" AS ENUM('DELIVERED', 'SKIPPED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('DRAFT', 'ISSUED', 'PAID', 'OVERDUE', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."party_status" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TYPE "public"."purchase_status" AS ENUM('PURCHASED', 'SKIPPED', 'CANCELLED');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"email" varchar(320),
	"phone" varchar(30) NOT NULL,
	"address" text NOT NULL,
	"status" "party_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"subscription_id" uuid NOT NULL,
	"delivery_date" date NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"status" "delivery_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliveries_unit_price_non_negative" CHECK ("deliveries"."unit_price" >= 0),
	CONSTRAINT "deliveries_status_quantity_check" CHECK (("deliveries"."status" = 'DELIVERED' AND "deliveries"."quantity" > 0) OR ("deliveries"."status" IN ('SKIPPED', 'CANCELLED') AND "deliveries"."quantity" = 0))
);
--> statement-breakpoint
CREATE TABLE "purchases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplier_id" uuid NOT NULL,
	"subscription_id" uuid NOT NULL,
	"purchase_date" date NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"status" "purchase_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "purchases_unit_price_non_negative" CHECK ("purchases"."unit_price" >= 0),
	CONSTRAINT "purchases_status_quantity_check" CHECK (("purchases"."status" = 'PURCHASED' AND "purchases"."quantity" > 0) OR ("purchases"."status" IN ('SKIPPED', 'CANCELLED') AND "purchases"."quantity" = 0))
);
--> statement-breakpoint
CREATE TABLE "customer_invoice_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"delivery_id" uuid NOT NULL,
	"service_date" date NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	CONSTRAINT "customer_invoice_items_quantity_non_negative" CHECK ("customer_invoice_items"."quantity" >= 0),
	CONSTRAINT "customer_invoice_items_unit_price_non_negative" CHECK ("customer_invoice_items"."unit_price" >= 0),
	CONSTRAINT "customer_invoice_items_amount_non_negative" CHECK ("customer_invoice_items"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "customer_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"billing_period_start" date NOT NULL,
	"billing_period_end" date NOT NULL,
	"service_period_start" date NOT NULL,
	"service_period_end" date NOT NULL,
	"billable_days" integer NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"is_prorated" boolean DEFAULT false NOT NULL,
	"status" "invoice_status" DEFAULT 'DRAFT' NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_invoices_amount_non_negative" CHECK ("customer_invoices"."amount" >= 0),
	CONSTRAINT "customer_invoices_billable_days_non_negative" CHECK ("customer_invoices"."billable_days" >= 0),
	CONSTRAINT "customer_invoices_billing_period_check" CHECK ("customer_invoices"."billing_period_start" <= "customer_invoices"."billing_period_end"),
	CONSTRAINT "customer_invoices_service_period_check" CHECK ("customer_invoices"."service_period_start" <= "customer_invoices"."service_period_end")
);
--> statement-breakpoint
CREATE TABLE "supplier_invoice_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"purchase_id" uuid NOT NULL,
	"service_date" date NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	CONSTRAINT "supplier_invoice_items_quantity_non_negative" CHECK ("supplier_invoice_items"."quantity" >= 0),
	CONSTRAINT "supplier_invoice_items_unit_price_non_negative" CHECK ("supplier_invoice_items"."unit_price" >= 0),
	CONSTRAINT "supplier_invoice_items_amount_non_negative" CHECK ("supplier_invoice_items"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "supplier_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplier_id" uuid NOT NULL,
	"billing_period_start" date NOT NULL,
	"billing_period_end" date NOT NULL,
	"service_period_start" date NOT NULL,
	"service_period_end" date NOT NULL,
	"billable_days" integer NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"is_prorated" boolean DEFAULT false NOT NULL,
	"status" "invoice_status" DEFAULT 'DRAFT' NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "supplier_invoices_amount_non_negative" CHECK ("supplier_invoices"."amount" >= 0),
	CONSTRAINT "supplier_invoices_billable_days_non_negative" CHECK ("supplier_invoices"."billable_days" >= 0),
	CONSTRAINT "supplier_invoices_billing_period_check" CHECK ("supplier_invoices"."billing_period_start" <= "supplier_invoices"."billing_period_end"),
	CONSTRAINT "supplier_invoices_service_period_check" CHECK ("supplier_invoices"."service_period_start" <= "supplier_invoices"."service_period_end")
);
--> statement-breakpoint
CREATE TABLE "customer_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"cost_per_litre" numeric(14, 2) NOT NULL,
	"default_quantity" numeric(10, 3) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_subscriptions_cost_per_litre_non_negative" CHECK ("customer_subscriptions"."cost_per_litre" >= 0),
	CONSTRAINT "customer_subscriptions_default_quantity_positive" CHECK ("customer_subscriptions"."default_quantity" > 0),
	CONSTRAINT "customer_subscriptions_date_range_check" CHECK ("customer_subscriptions"."end_date" IS NULL OR "customer_subscriptions"."start_date" <= "customer_subscriptions"."end_date")
);
--> statement-breakpoint
CREATE TABLE "supplier_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplier_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"cost_per_litre" numeric(14, 2) NOT NULL,
	"default_quantity" numeric(10, 3) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "supplier_subscriptions_cost_per_litre_non_negative" CHECK ("supplier_subscriptions"."cost_per_litre" >= 0),
	CONSTRAINT "supplier_subscriptions_default_quantity_positive" CHECK ("supplier_subscriptions"."default_quantity" > 0),
	CONSTRAINT "supplier_subscriptions_date_range_check" CHECK ("supplier_subscriptions"."end_date" IS NULL OR "supplier_subscriptions"."start_date" <= "supplier_subscriptions"."end_date")
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"email" varchar(320),
	"phone" varchar(30) NOT NULL,
	"address" text NOT NULL,
	"status" "party_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_subscription_id_customer_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."customer_subscriptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_subscription_id_supplier_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."supplier_subscriptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_invoice_items" ADD CONSTRAINT "customer_invoice_items_invoice_id_customer_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."customer_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_invoice_items" ADD CONSTRAINT "customer_invoice_items_delivery_id_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."deliveries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_invoices" ADD CONSTRAINT "customer_invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_invoice_items" ADD CONSTRAINT "supplier_invoice_items_invoice_id_supplier_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."supplier_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_invoice_items" ADD CONSTRAINT "supplier_invoice_items_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_invoices" ADD CONSTRAINT "supplier_invoices_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_subscriptions" ADD CONSTRAINT "customer_subscriptions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_subscriptions" ADD CONSTRAINT "supplier_subscriptions_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customers_status_name_idx" ON "customers" USING btree ("status","name");--> statement-breakpoint
CREATE UNIQUE INDEX "deliveries_customer_date_unique" ON "deliveries" USING btree ("customer_id","delivery_date");--> statement-breakpoint
CREATE INDEX "deliveries_date_status_idx" ON "deliveries" USING btree ("delivery_date","status");--> statement-breakpoint
CREATE UNIQUE INDEX "purchases_supplier_date_unique" ON "purchases" USING btree ("supplier_id","purchase_date");--> statement-breakpoint
CREATE INDEX "purchases_date_status_idx" ON "purchases" USING btree ("purchase_date","status");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_invoice_items_delivery_unique" ON "customer_invoice_items" USING btree ("delivery_id");--> statement-breakpoint
CREATE INDEX "customer_invoice_items_invoice_idx" ON "customer_invoice_items" USING btree ("invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_invoices_billing_period_unique" ON "customer_invoices" USING btree ("customer_id","billing_period_start","billing_period_end");--> statement-breakpoint
CREATE INDEX "customer_invoices_period_status_idx" ON "customer_invoices" USING btree ("billing_period_start","billing_period_end","status");--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_invoice_items_purchase_unique" ON "supplier_invoice_items" USING btree ("purchase_id");--> statement-breakpoint
CREATE INDEX "supplier_invoice_items_invoice_idx" ON "supplier_invoice_items" USING btree ("invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_invoices_billing_period_unique" ON "supplier_invoices" USING btree ("supplier_id","billing_period_start","billing_period_end");--> statement-breakpoint
CREATE INDEX "supplier_invoices_period_status_idx" ON "supplier_invoices" USING btree ("billing_period_start","billing_period_end","status");--> statement-breakpoint
CREATE INDEX "customer_subscriptions_customer_start_idx" ON "customer_subscriptions" USING btree ("customer_id","start_date");--> statement-breakpoint
CREATE INDEX "supplier_subscriptions_supplier_start_idx" ON "supplier_subscriptions" USING btree ("supplier_id","start_date");--> statement-breakpoint
CREATE INDEX "suppliers_status_name_idx" ON "suppliers" USING btree ("status","name");