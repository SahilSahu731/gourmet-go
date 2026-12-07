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
      "DATABASE_URL is not set. Start the local database with `docker compose up -d` " +
        "and copy .env.example to .env (see README).",
    );
  }
  // Serverless functions each hold their own pool: keep it small there and use a pooled URL (Neon/Supabase).
  const max = Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 3 : 10);
  const client = postgres(url, { max, prepare: false, idle_timeout: 20, connect_timeout: 10 });
  return drizzle(client, { schema });
}
