DROP INDEX "users_single_owner_unique";--> statement-breakpoint
CREATE UNIQUE INDEX "users_single_owner_unique" ON "users" USING btree ("role") WHERE "users"."role" = 'OWNER';