import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { pgTable, text as pgText, serial, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Check if using PostgreSQL
const isPostgres = !!process.env.DATABASE_URL;

// PostgreSQL Schema
export const emailQueuePg = pgTable("email_queue", {
  id: serial("id").primaryKey(),
  recipientEmail: pgText("recipient_email").notNull(),
  recipientName: pgText("recipient_name").notNull(),
  subject: pgText("subject").notNull(),
  message: pgText("message").notNull(),
  certificateImage: pgText("certificate_image").notNull(),
  status: pgText("status").notNull().default("pending"),
  errorMessage: pgText("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  sentAt: timestamp("sent_at"),
});

// SQLite Schema
export const emailQueueSqlite = sqliteTable("email_queue", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  certificateImage: text("certificate_image").notNull(),
  status: text("status").notNull().default("pending"),
  errorMessage: text("error_message"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  sentAt: text("sent_at"),
});

// Export the appropriate schema based on database type
export const emailQueue = isPostgres ? emailQueuePg : emailQueueSqlite;

export type EmailQueue = typeof emailQueue.$inferSelect;
export type NewEmailQueue = typeof emailQueue.$inferInsert;
