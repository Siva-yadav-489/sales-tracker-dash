import { defineConfig } from "drizzle-kit";

import { installNeonDnsFallback, withVerifyFullSsl } from "./src/db/connection";

installNeonDnsFallback();

const connectionString = process.env.NEON_DATABASE_URL ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: connectionString ? withVerifyFullSsl(connectionString) : "",
  },
  strict: true,
  verbose: true,
});
