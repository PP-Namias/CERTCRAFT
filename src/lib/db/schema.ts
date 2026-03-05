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

// ========== Email History Schema ==========

// PostgreSQL Email History
export const emailHistoryPg = pgTable("email_history", {
  id: serial("id").primaryKey(),
  recipientEmail: pgText("recipient_email").notNull(),
  recipientName: pgText("recipient_name").notNull(),
  subject: pgText("subject").notNull(),
  message: pgText("message").notNull(),
  certificateImage: pgText("certificate_image").notNull(),
  status: pgText("status").notNull().default("sent"),
  errorMessage: pgText("error_message"),
  providerResponse: pgText("provider_response"),
  senderId: pgText("sender_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// SQLite Email History
export const emailHistorySqlite = sqliteTable("email_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  certificateImage: text("certificate_image").notNull(),
  status: text("status").notNull().default("sent"),
  errorMessage: text("error_message"),
  providerResponse: text("provider_response"),
  senderId: text("sender_id"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Export the appropriate email history schema based on database type
export const emailHistory = isPostgres ? emailHistoryPg : emailHistorySqlite;

export type EmailHistory = typeof emailHistory.$inferSelect;
export type NewEmailHistory = typeof emailHistory.$inferInsert;
