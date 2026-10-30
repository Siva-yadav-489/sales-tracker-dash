import { sql } from "drizzle-orm";
import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { milkTypeEnum, partyStatusEnum, timePreferenceEnum } from "./enums";

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 30 }).notNull(),
    address: text("address").notNull(),
    milkType: milkTypeEnum("milk_type").default("COW").notNull(),
    timePreference: timePreferenceEnum("time_preference").default("EVENING").notNull(),
    status: partyStatusEnum("status").default("ACTIVE").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (table) => [
    index("customers_user_id_idx").on(table.userId),
    index("customers_status_name_idx").on(table.status, table.name),
  ],
);
