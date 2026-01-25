// Database Restore Script for CERTCRAFT
// Restores database from a backup file

const fs = require("fs");
const path = require("path");

const dataDir = path.join(process.cwd(), "data");
const backupDir = path.join(process.cwd(), "backups");
const dbPath = path.join(dataDir, "certificates.db");

// Get backup file from command line argument
const backupFile = process.argv[2];

if (!backupFile) {
  console.error("\n✗ Please specify a backup file to restore");
  console.log("\nUsage: node restore-database.js <backup-filename>");
  console.log("\nExample: node restore-database.js certificates-backup-2026-01-04T10-30-00.db");
  
  // List available backups
  if (fs.existsSync(backupDir)) {
    const backups = fs.readdirSync(backupDir)
      .filter(file => file.startsWith("certificates-backup-") && file.endsWith(".db"))
      .sort()
      .reverse();
    
    if (backups.length > 0) {
      console.log("\nAvailable backups:");
      backups.slice(0, 10).forEach((backup) => {
        console.log(`  - ${backup}`);
      });
    } else {
      console.log("\nℹ️  No backups found in the backups directory.");
    }
  }
  
  process.exit(1);
}

const backupPath = path.join(backupDir, backupFile);

// Check if backup file exists
if (!fs.existsSync(backupPath)) {
  console.error(`\n✗ Backup file not found: ${backupFile}`);
  console.log(`\nLooked in: ${backupDir}`);
  process.exit(1);
}

// Create data directory if it doesn't exist
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log("✓ Created data directory");
}

// Backup current database before restoring
if (fs.existsSync(dbPath)) {
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, -5);
  const preRestoreBackup = path.join(backupDir, `pre-restore-backup-${timestamp}.db`);
  
  try {
    fs.copyFileSync(dbPath, preRestoreBackup);
    console.log(`\n✓ Created pre-restore backup: pre-restore-backup-${timestamp}.db`);
  } catch (error) {
    console.error("\n✗ Error creating pre-restore backup:", error.message);
    console.log("\n⚠️  Continuing with restore anyway...");
  }
}

try {
  // Restore database
  fs.copyFileSync(backupPath, dbPath);
  
  const stats = fs.statSync(dbPath);
  const fileSizeKB = (stats.size / 1024).toFixed(2);
  
  console.log("\n✓ Database restored successfully!");
  console.log(`  Restored from: ${backupFile}`);
  console.log(`  Size: ${fileSizeKB} KB`);
  console.log(`  Location: ${dbPath}`);
  console.log("\n✓ Restore complete!");
} catch (error) {
  console.error("\n✗ Error restoring database:", error.message);
  process.exit(1);
}
