import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { getPoolConfig } from "@/db/connection";
import * as schema from "@/db/schema";

const globalForDatabase = globalThis as unknown as {
  databasePool?: Pool;
};

const pool = globalForDatabase.databasePool ?? new Pool(getPoolConfig());

globalForDatabase.databasePool = pool;

export const db = drizzle({ client: pool, schema });
