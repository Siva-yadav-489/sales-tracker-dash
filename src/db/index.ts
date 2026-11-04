import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { getPoolConfig } from "@/db/connection";
import * as schema from "@/db/schema";

const globalForDatabase = globalThis as unknown as {
  databasePool?: Pool;
};

const pool = globalForDatabase.databasePool ?? new Pool(getPoolConfig());

// Handle errors on idle clients in the pool to prevent process-level unhandled exceptions
pool.on("error", (err) => {
  console.warn("[Database Pool Warning]", err?.message || err);
});

globalForDatabase.databasePool = pool;

export const db = drizzle({ client: pool, schema });
