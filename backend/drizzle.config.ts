
import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

// Memuat DATABASE_URL dari .env.local
loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./server/db/schema/index.ts",
  out: "./server/db/migrations",
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
