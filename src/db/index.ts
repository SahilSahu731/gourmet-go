import "server-only";
import { createDb, type Db } from "./client";

const globalForDb = globalThis as unknown as { __db?: Db };

/**
 * Shared database handle. Reused across hot reloads in development so we
 * don't open a new connection (or a second PGlite instance) on every edit.
 */
export const db: Db = globalForDb.__db ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;

export * as schema from "./schema";
