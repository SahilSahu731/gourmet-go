import "dotenv/config";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "../src/db/client";

async function main() {
  await migrate(createDb(), { migrationsFolder: "./drizzle" });
  console.log("✔ Database migrated");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
