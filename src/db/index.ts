import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "@/db/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set before using the database.");
}

const globalForDatabase = globalThis as unknown as {
  databasePool?: Pool;
};

const pool =
  globalForDatabase.databasePool ??
  new Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

globalForDatabase.databasePool = pool;

export const db = drizzle({ client: pool, schema });
