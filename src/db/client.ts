import fs from "node:fs";
import path from "node:path";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

export const PGLITE_DIR = path.join(process.cwd(), ".data", "pglite");

/**
 * Uses Postgres when DATABASE_URL is set (production, or a local server),
 * otherwise an embedded PGlite database stored in `.data/pglite`.
 * Both speak the same SQL, so the rest of the app doesn't care which.
 */
export function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, { max: 5, prepare: false });
    return drizzlePostgres(client, { schema });
  }
  fs.mkdirSync(path.dirname(PGLITE_DIR), { recursive: true });
  const client = new PGlite(PGLITE_DIR);
  // The PGlite and postgres-js drivers share the same query builder API.
  return drizzlePglite(client, { schema }) as unknown as Db;
}
