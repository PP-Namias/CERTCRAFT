import Database from "better-sqlite3";
import { drizzle as drizzleSQLite } from "drizzle-orm/better-sqlite3";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

// Determine which database to use
const isDatabaseUrlSet = !!process.env.DATABASE_URL;

let db: ReturnType<typeof drizzleSQLite> | ReturnType<typeof drizzlePostgres>;

if (isDatabaseUrlSet) {
  // Use PostgreSQL (Neon) for production
  console.log("🔗 Connecting to Neon PostgreSQL database...");
  const connectionString = process.env.DATABASE_URL!;
  const client = postgres(connectionString, { prepare: false });
  db = drizzlePostgres(client, { schema });
  console.log("✅ Connected to PostgreSQL");
} else {
  // Use SQLite for development
  console.log("📁 Using SQLite database (development mode)");
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "certificates.db");
  const sqlite = new Database(dbPath);
  db = drizzleSQLite(sqlite, { schema });
  console.log("✅ SQLite database ready");
}

export { db };
