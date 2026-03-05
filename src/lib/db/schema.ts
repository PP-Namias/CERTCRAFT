import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import {
  pgTable,
  text as pgText,
  serial,
  timestamp,
  boolean as pgBoolean,
  integer as pgInteger,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Check if using PostgreSQL
const isPostgres = !!process.env.DATABASE_URL;

// PostgreSQL Schema
export const emailQueuePg = pgTable("email_queue", {
  id: serial("id").primaryKey(),
  firebaseUid: pgText("firebase_uid").notNull().default(""),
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
  firebaseUid: text("firebase_uid").notNull().default(""),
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
  firebaseUid: pgText("firebase_uid").notNull().default(""),
  recipientEmail: pgText("recipient_email").notNull(),
  recipientName: pgText("recipient_name").notNull(),
  subject: pgText("subject").notNull(),
  message: pgText("message").notNull(),
  certificateImage: pgText("certificate_image").notNull(),
  status: pgText("status").notNull().default("sent"),
  method: pgText("method").default("smtp"),
  errorMessage: pgText("error_message"),
  providerResponse: pgText("provider_response"),
  senderId: pgText("sender_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// SQLite Email History
export const emailHistorySqlite = sqliteTable("email_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  firebaseUid: text("firebase_uid").notNull().default(""),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  certificateImage: text("certificate_image").notNull(),
  status: text("status").notNull().default("sent"),
  method: text("method").default("smtp"),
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

// ========== User SMTP Settings Schema ==========

// PostgreSQL User SMTP Settings
export const userSmtpSettingsPg = pgTable("user_smtp_settings", {
  id: serial("id").primaryKey(),
  firebaseUid: pgText("firebase_uid").notNull().unique(),
  smtpHost: pgText("smtp_host").notNull().default("smtp.gmail.com"),
  smtpPort: pgInteger("smtp_port").notNull().default(587),
  smtpUser: pgText("smtp_user").notNull(),
  smtpPass: pgText("smtp_pass").notNull(), // AES-256-GCM encrypted
  fromName: pgText("from_name").notNull(),
  isVerified: pgBoolean("is_verified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// SQLite User SMTP Settings
export const userSmtpSettingsSqlite = sqliteTable("user_smtp_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  firebaseUid: text("firebase_uid").notNull().unique(),
  smtpHost: text("smtp_host").notNull().default("smtp.gmail.com"),
  smtpPort: integer("smtp_port").notNull().default(587),
  smtpUser: text("smtp_user").notNull(),
  smtpPass: text("smtp_pass").notNull(), // AES-256-GCM encrypted
  fromName: text("from_name").notNull(),
  isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Export the appropriate SMTP settings schema based on database type
export const userSmtpSettings = isPostgres
  ? userSmtpSettingsPg
  : userSmtpSettingsSqlite;

export type UserSmtpSettings = typeof userSmtpSettings.$inferSelect;
export type NewUserSmtpSettings = typeof userSmtpSettings.$inferInsert;
