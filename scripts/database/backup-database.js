// Database Backup Script for CERTCRAFT
// Creates timestamped backups of the SQLite database

const fs = require("fs");
const path = require("path");

const dataDir = path.join(process.cwd(), "data");
const backupDir = path.join(process.cwd(), "backups");
const dbPath = path.join(dataDir, "certificates.db");

// Create backups directory if it doesn't exist
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
  console.log("✓ Created backups directory");
}

// Check if database exists
if (!fs.existsSync(dbPath)) {
  console.error("✗ Database file not found at:", dbPath);
  console.log("\nℹ️  Make sure you have run the application at least once to create the database.");
  process.exit(1);
}

// Create timestamped backup filename
const timestamp = new Date()
  .toISOString()
  .replace(/[:.]/g, "-")
  .slice(0, -5); // Remove milliseconds
const backupFilename = `certificates-backup-${timestamp}.db`;
const backupPath = path.join(backupDir, backupFilename);

try {
  // Copy database file
  fs.copyFileSync(dbPath, backupPath);
  
  const stats = fs.statSync(backupPath);
  const fileSizeKB = (stats.size / 1024).toFixed(2);
  
  console.log("\n✓ Database backup created successfully!");
  console.log(`  File: ${backupFilename}`);
  console.log(`  Size: ${fileSizeKB} KB`);
  console.log(`  Location: ${backupPath}`);
  
  // List recent backups
  const backups = fs.readdirSync(backupDir)
    .filter(file => file.startsWith("certificates-backup-") && file.endsWith(".db"))
    .sort()
    .reverse();
  
  console.log(`\n✓ Total backups: ${backups.length}`);
  
  if (backups.length > 5) {
    console.log(`\nℹ️  You have ${backups.length} backups. Consider cleaning up old backups to save space.`);
    console.log("   Keep the most recent 5-10 backups and delete the rest.");
  }
  
  console.log("\n✓ Backup complete!");
} catch (error) {
  console.error("\n✗ Error creating backup:", error.message);
  process.exit(1);
}
