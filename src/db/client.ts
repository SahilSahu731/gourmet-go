import { drizzle } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

/** Connects to Postgres using DATABASE_URL (local Docker, Neon, Supabase…). */
export function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and add your Neon " +
        "connection string (see README → Getting started).",
    );
  }
  const client = postgres(url, { max: 10, prepare: false });
  return drizzle(client, { schema });
}
