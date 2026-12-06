import "dotenv/config";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { createDb } from "../src/db/client";

async function main() {
  const db = createDb();
  const migrationsFolder = "./drizzle";
  if (process.env.DATABASE_URL) {
    await migratePostgres(db, { migrationsFolder });
  } else {
    await migratePglite(db as unknown as PgliteDatabase, { migrationsFolder });
  }
  console.log("✔ Database migrated");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
