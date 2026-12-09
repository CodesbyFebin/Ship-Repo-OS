import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl?.startsWith("file:/")) {
  throw new Error("The container requires an absolute SQLite DATABASE_URL.");
}

const db = new DatabaseSync(databaseUrl.slice("file:".length));
try {
  db.exec("PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE;");
  const existing = db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' LIMIT 1").get();
  if (!existing) {
    db.exec(readFileSync(new URL("./initial-schema.sql", import.meta.url), "utf8"));
    console.log("Initialized ShipOS SQLite schema.");
  }
  db.exec("COMMIT;");
} finally {
  db.close();
}
