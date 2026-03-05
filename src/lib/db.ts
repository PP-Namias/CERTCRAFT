import { db } from "./db/client";
import { emailQueue, emailHistory } from "./db/schema";
import { eq, sql } from "drizzle-orm";
import { EmailQueueItem, EmailQueueStats } from "@/types/email-queue";

/**
 * Insert new email into queue
 */
export async function insertEmailQueue(data: {
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  certificateImage: string;
}): Promise<EmailQueueItem> {
  const result = await (db as any).insert(emailQueue).values({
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
 * Get email queue items with optional filters
 */
export async function getEmailQueue(filters?: {
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<EmailQueueItem[]> {
  // For now, return all items - filtering can be added later
  const result = await (db as any)
    .select()
    .from(emailQueue)
    .orderBy(sql`${emailQueue.createdAt} DESC`)
    .limit(50);

  return result as EmailQueueItem[];
}

/**
 * Update email queue item status
 */
export async function updateEmailQueueStatus(data: {
  id: number;
  status: string;
  errorMessage?: string | null;
  sentAt?: string | null;
}): Promise<EmailQueueItem> {
  const result = await (db as any).update(emailQueue)
    .set({
      status: data.status,
      errorMessage: data.errorMessage,
      sentAt: data.sentAt,
    })
    .where(eq(emailQueue.id, data.id))
    .returning();

  return result[0] as EmailQueueItem;
}

/**
 * Delete email queue item
 */
export async function deleteEmailQueue(id: number): Promise<void> {
  await (db as any).delete(emailQueue).where(eq(emailQueue.id, id));
}

/**
 * Get email queue statistics
 */
export async function getEmailQueueStats(): Promise<EmailQueueStats> {
  const result = await (db as any)
    .select({
      total: sql<number>`count(*)`,
      pending: sql<number>`count(case when ${emailQueue.status} = 'pending' then 1 end)`,
      sent: sql<number>`count(case when ${emailQueue.status} = 'sent' then 1 end)`,
      failed: sql<number>`count(case when ${emailQueue.status} = 'failed' then 1 end)`,
    })
    .from(emailQueue);

  return result[0];
}

/**
 * Test database connection
 */
export async function testConnection(): Promise<boolean> {
  try {
    await (db as any).select().from(emailQueue).limit(1);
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
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  certificateImage: string;
  status: string;
  errorMessage?: string | null;
  providerResponse?: string | null;
  senderId?: string | null;
}) {
  const result = await (db as any).insert(emailHistory).values({
    recipientEmail: data.recipientEmail,
    recipientName: data.recipientName,
    subject: data.subject,
    message: data.message,
    certificateImage: data.certificateImage,
    status: data.status,
    errorMessage: data.errorMessage || null,
    providerResponse: data.providerResponse || null,
    senderId: data.senderId || null,
  }).returning();

  return result[0];
}
