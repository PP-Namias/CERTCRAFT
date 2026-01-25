// migrate-to-postgres.js
// Run this script to create tables in your Neon PostgreSQL database

require("dotenv").config({ path: ".env.local" });
const postgres = require("postgres");

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ DATABASE_URL environment variable is not set");
  console.log("\nPlease add your Neon PostgreSQL connection string to .env.local:");
  console.log("DATABASE_URL=postgresql://...");
  process.exit(1);
}

const sql = postgres(connectionString, { prepare: false });

async function migrate() {
  console.log("🚀 Starting PostgreSQL migration...\n");

  try {
    // Create email_queue table
    console.log("📝 Creating email_queue table...");
    
    await sql`
      CREATE TABLE IF NOT EXISTS email_queue (
        id SERIAL PRIMARY KEY,
        recipient_email TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        certificate_image TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        error_message TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        sent_at TIMESTAMP
      )
    `;

    console.log("✅ email_queue table created successfully");

    // Create indexes for better performance
    console.log("\n📝 Creating indexes...");
    
    await sql`
      CREATE INDEX IF NOT EXISTS idx_email_queue_status 
      ON email_queue(status)
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_email_queue_created_at 
      ON email_queue(created_at DESC)
    `;

    console.log("✅ Indexes created successfully");

    // Check table
    const result = await sql`
      SELECT COUNT(*) as count FROM email_queue
    `;

    console.log(`\n✅ Migration complete!`);
    console.log(`📊 Current email queue items: ${result[0].count}`);
    console.log("\n🎉 Your Neon PostgreSQL database is ready!");

    await sql.end();
  } catch (error) {
    console.error("\n❌ Migration failed:", error.message);
    console.error("\nFull error:", error);
    process.exit(1);
  }
}

migrate();
