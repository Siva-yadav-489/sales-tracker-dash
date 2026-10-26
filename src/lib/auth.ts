import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { count } from "drizzle-orm";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { users } from "@/db/schema/auth";

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true,
    transaction: true,
  }),
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "OWNER",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const [existing] = await db.select({ total: count() }).from(users);
          if ((existing?.total ?? 0) > 0) {
            throw new APIError("BAD_REQUEST", { message: "Registration is closed. Contact the owner." });
          }
          return { data: { ...user, role: "OWNER" } };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
