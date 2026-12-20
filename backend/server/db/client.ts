import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import { requireServerEnvVar } from "@/lib/env";
import * as schema from "@/server/db/schema";

type DatabaseInstance = PostgresJsDatabase<typeof schema>;

declare global {
  var __cekendorseSql: Sql | undefined;
  var __cekendorseDb: DatabaseInstance | undefined;
}

export function getDb(): DatabaseInstance {
  if (globalThis.__cekendorseDb) {
    return globalThis.__cekendorseDb;
  }

  const databaseUrl = requireServerEnvVar("DATABASE_URL");
  const sqlClient =
    globalThis.__cekendorseSql ??
    postgres(databaseUrl, {
      prepare: false,
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });

  const db = drizzle(sqlClient, { schema });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__cekendorseSql = sqlClient;
    globalThis.__cekendorseDb = db;
  }

  return db;
}
