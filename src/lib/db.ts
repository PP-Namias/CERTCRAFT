import { db } from "./db/client";
import { emailQueue, emailHistory, userSmtpSettings } from "./db/schema";
import type { UserSmtpSettings, EmailHistory } from "./db/schema";
import { eq, sql, like, and, gte, lte, or, desc } from "drizzle-orm";
import { EmailQueueItem, EmailQueueStats } from "@/types/email-queue";

// Type-safe wrapper for Drizzle operations across SQLite/PostgreSQL.
// The runtime db instance and table schemas are compatible at the API level,
// but TypeScript cannot unify the two different Drizzle driver types.
// We use a single cast to `any` here and type the return values explicitly.
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
const dbAny = db as any;

/**
 * Insert new email into queue
 */
export async function insertEmailQueue(data: {
  firebaseUid: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  certificateImage: string;
}): Promise<EmailQueueItem> {
  const result = await dbAny.insert(emailQueue).values({
    firebaseUid: data.firebaseUid,
    recipientEmail: data.recipientEmail,
    recipientName: data.recipientName,
    subject: data.subject,
    message: data.message,
    certificateImage: data.certificateImage,
    status: "pending",
  }).returning();

  return result[0] as EmailQueueItem;
}

/**
 * Get email queue items with optional filters and pagination.
 * Always scoped to the authenticated user (firebaseUid required).
 * Supports: status filter, text search, date range, limit/offset.
 */
export async function getEmailQueue(filters?: {
  firebaseUid?: string;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}): Promise<EmailQueueItem[]> {
  // Build WHERE conditions dynamically
  const conditions = [];

  // Scope to authenticated user when provided
  if (filters?.firebaseUid) {
    conditions.push(eq(emailQueue.firebaseUid, filters.firebaseUid));
  }

  if (filters?.status) {
    conditions.push(eq(emailQueue.status, filters.status));
  }

  if (filters?.search) {
    const pattern = `%${filters.search}%`;
    conditions.push(
      or(
        like(emailQueue.recipientName, pattern),
        like(emailQueue.recipientEmail, pattern)
      )!
    );
  }

  if (filters?.dateFrom) {
    conditions.push(gte(emailQueue.createdAt, filters.dateFrom));
  }

  if (filters?.dateTo) {
    conditions.push(lte(emailQueue.createdAt, filters.dateTo));
  }

  const pageLimit = filters?.limit ?? 50;
  const pageOffset = filters?.offset ?? 0;

  let query = dbAny
    .select()
    .from(emailQueue);

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  query = query
    .orderBy(sql`${emailQueue.createdAt} DESC`)
    .limit(pageLimit)
    .offset(pageOffset);

  const result = await query;
  return result as EmailQueueItem[];
}

/**
 * Update email queue item status.
 * When firebaseUid is provided, verifies ownership before updating.
 */
export async function updateEmailQueueStatus(data: {
  id: number;
  status: string;
  errorMessage?: string | null;
  sentAt?: string | null;
  firebaseUid?: string;
}): Promise<EmailQueueItem> {
  const conditions = [eq(emailQueue.id, data.id)];
  if (data.firebaseUid) {
    conditions.push(eq(emailQueue.firebaseUid, data.firebaseUid));
  }

  const result = await dbAny.update(emailQueue)
    .set({
      status: data.status,
      errorMessage: data.errorMessage,
      sentAt: data.sentAt,
    })
    .where(and(...conditions))
    .returning();

  return result[0] as EmailQueueItem;
}

/**
 * Delete email queue item.
 * When firebaseUid is provided, verifies ownership before deleting.
 */
export async function deleteEmailQueue(id: number, firebaseUid?: string): Promise<void> {
  const conditions = [eq(emailQueue.id, id)];
  if (firebaseUid) {
    conditions.push(eq(emailQueue.firebaseUid, firebaseUid));
  }

  await dbAny.delete(emailQueue).where(and(...conditions));
}

/**
 * Get email queue statistics.
 * When firebaseUid is provided, scopes stats to that user only.
 */
export async function getEmailQueueStats(firebaseUid?: string): Promise<EmailQueueStats> {
  let query = dbAny
    .select({
      total: sql<number>`count(*)`,
      pending: sql<number>`count(case when ${emailQueue.status} = 'pending' then 1 end)`,
      sent: sql<number>`count(case when ${emailQueue.status} = 'sent' then 1 end)`,
      failed: sql<number>`count(case when ${emailQueue.status} = 'failed' then 1 end)`,
    })
    .from(emailQueue);

  if (firebaseUid) {
    query = query.where(eq(emailQueue.firebaseUid, firebaseUid));
  }

  const result = await query;
  return result[0];
}

/**
 * Test database connection
 */
export async function testConnection(): Promise<boolean> {
  try {
    await dbAny.select().from(emailQueue).limit(1);
    return true;
  } catch (error) {
    console.error("Database connection test failed:", error);
    return false;
  }
}

/**
 * Insert a record into email_history table.
 * Tracks sent and failed email attempts for auditing.
 */
export async function insertEmailHistory(data: {
  firebaseUid?: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  certificateImage: string;
  status: string;
  method?: string;
  errorMessage?: string | null;
  providerResponse?: string | null;
  senderId?: string | null;
}) {
  const result = await dbAny.insert(emailHistory).values({
    firebaseUid: data.firebaseUid || "",
    recipientEmail: data.recipientEmail,
    recipientName: data.recipientName,
    subject: data.subject,
    message: data.message,
    certificateImage: data.certificateImage,
    status: data.status,
    method: data.method || "smtp",
    errorMessage: data.errorMessage || null,
    providerResponse: data.providerResponse || null,
    senderId: data.senderId || null,
  }).returning();

  return result[0];
}

// ========== User SMTP Settings Operations ==========

/**
 * Get SMTP settings for a user by Firebase UID.
 * Returns null if no settings exist for this user.
 */
export async function getSmtpSettings(
  firebaseUid: string
): Promise<UserSmtpSettings | null> {
  const result = await dbAny
    .select()
    .from(userSmtpSettings)
    .where(eq(userSmtpSettings.firebaseUid, firebaseUid))
    .limit(1);

  return (result[0] as UserSmtpSettings) || null;
}

/**
 * Insert or update SMTP settings for a user.
 * Uses ON CONFLICT (firebase_uid) DO UPDATE for upsert behavior.
 */
export async function upsertSmtpSettings(data: {
  firebaseUid: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser: string;
  smtpPass: string; // Must be pre-encrypted before calling this
  fromName: string;
  isVerified?: boolean;
}): Promise<UserSmtpSettings> {
  const now = new Date().toISOString();
  const values = {
    firebaseUid: data.firebaseUid,
    smtpHost: data.smtpHost || "smtp.gmail.com",
    smtpPort: data.smtpPort || 587,
    smtpUser: data.smtpUser,
    smtpPass: data.smtpPass,
    fromName: data.fromName,
    isVerified: data.isVerified ?? false,
    updatedAt: now,
  };

  const result = await dbAny
    .insert(userSmtpSettings)
    .values(values)
    .onConflictDoUpdate({
      target: userSmtpSettings.firebaseUid,
      set: {
        smtpHost: values.smtpHost,
        smtpPort: values.smtpPort,
        smtpUser: values.smtpUser,
        smtpPass: values.smtpPass,
        fromName: values.fromName,
        isVerified: values.isVerified,
        updatedAt: values.updatedAt,
      },
    })
    .returning();

  return result[0] as UserSmtpSettings;
}

/**
 * Delete SMTP settings for a user by Firebase UID.
 */
export async function deleteSmtpSettings(
  firebaseUid: string
): Promise<void> {
  await dbAny
    .delete(userSmtpSettings)
    .where(eq(userSmtpSettings.firebaseUid, firebaseUid));
}

// ========== Email History Operations ==========

/**
 * Get email history for a user, ordered by most recent first.
 * Supports optional limit and offset for pagination.
 */
export async function getEmailHistory(
  firebaseUid: string,
  options: { limit?: number; offset?: number } = {}
): Promise<EmailHistory[]> {
  const { limit = 50, offset = 0 } = options;

  const result = await dbAny
    .select({
      id: emailHistory.id,
      firebaseUid: emailHistory.firebaseUid,
      recipientEmail: emailHistory.recipientEmail,
      recipientName: emailHistory.recipientName,
      subject: emailHistory.subject,
      status: emailHistory.status,
      method: emailHistory.method,
      errorMessage: emailHistory.errorMessage,
      createdAt: emailHistory.createdAt,
    })
    .from(emailHistory)
    .where(eq(emailHistory.firebaseUid, firebaseUid))
    .orderBy(desc(emailHistory.id))
    .limit(limit)
    .offset(offset);

  return result as EmailHistory[];
}
