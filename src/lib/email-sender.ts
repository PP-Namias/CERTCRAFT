/**
 * src/lib/email-sender.ts
 *
 * High-level design scaffold for email sending workflow (sender rotation, retry/backoff, rate-limit handling)
 * Implement TDD-style: tests first in __tests__/email-sender.test.ts
 *
 * Exports:
 * - sendEmail(payload, options): attempts to send a single email using n8n webhook or provider
 * - sendWithRetry(payload, opts): wraps sendEmail with retry/backoff + Retry-After handling
 * - SenderPool class: maintains list of available senders and rotates them
 *
 * Notes:
 * - Do NOT hardcode production secrets here. Read configuration from environment or DB.
 * - All network calls should be mockable in tests.
 */

import type { EmailQueueItem } from "@/types/email-queue";
import { apiFetch } from "./api-client";

export interface SendOptions {
  maxRetries?: number;
  backoffFactor?: number; // multiplier for exponential backoff
  retryJitter?: number; // optional jitter in ms
}

export async function sendEmail(item: {
  email: string;
  subject: string;
  message: string;
  certificateImage: string;
  senderName?: string;
}): Promise<{ success: boolean; statusCode?: number; body?: any; headers?: any }> {
  // TODO: implement actual call to n8n webhook (via /api/send-certificate or direct to N8N_WEBHOOK_URL)
  // This function is intentionally minimal for now; tests should mock global.fetch
  try {
    const res = await apiFetch("/api/send-certificate", {
      method: "POST",
      body: JSON.stringify({
        email: item.email,
        subject: item.subject,
        message: item.message,
        certificateImage: item.certificateImage,
        email_sender_name: item.senderName,
      }),
    });

    const isText = typeof res.text === "function";
    const body = isText ? await res.text() : await res.json();

    // Normalize headers: attempt to provide a get(name) function when possible
    let headers: any = undefined;
    try {
      if (res && (res as any).headers) {
        headers = (res as any).headers;
      }
    } catch (e) {
      headers = undefined;
    }

    return { success: res.ok, statusCode: res.status, body, headers };
  } catch (error: any) {
    return { success: false, body: { error: error?.message || String(error) } };
  }
}

export let wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendWithRetry(item: {
  email: string;
  subject: string;
  message: string;
  certificateImage: string;
}, opts: SendOptions = {}): Promise<{ success: boolean; attempts: number; lastResponse: any }> {
  const maxRetries = opts.maxRetries ?? 3;
  const backoffFactor = opts.backoffFactor ?? 2;

  let attempt = 0;
  let lastResponse: any = null;

  while (attempt <= maxRetries) {
    attempt += 1;
    const res = await sendEmail(item);
    lastResponse = res;


    if (res.success) return { success: true, attempts: attempt, lastResponse: res };

    // If rate-limited (429) and server sent Retry-After header, respect it
    if (res.statusCode === 429) {
      let retryAfterSec: number | null = null;

      // Try headers.get('retry-after') if available
      try {
        const headers = (res as any).headers;
        if (headers && typeof headers.get === 'function') {
          const ra = headers.get('retry-after');
          if (ra) retryAfterSec = parseInt(ra, 10);
        } else if (headers && headers['retry-after']) {
          // sometimes headers are plain object
          const ra = headers['retry-after'];
          retryAfterSec = parseInt(ra, 10);
        }
      } catch (e) {
        // ignore
      }

      if (retryAfterSec && !Number.isNaN(retryAfterSec)) {
        await wait(retryAfterSec * 1000);
      } else {
        const retryAfterMs = 1000 * Math.pow(backoffFactor, attempt); // fallback
        await wait(retryAfterMs);
      }

      continue;
    }

    // For other failures, exponential backoff with jitter
    const delayMs = Math.pow(backoffFactor, attempt) * 250;
    const jitter = Math.floor(Math.random() * (opts.retryJitter ?? 100));
    await wait(delayMs + jitter);
  }

  return { success: false, attempts: attempt, lastResponse };
}

export class SenderPool {
  private senders: Array<{ id: string; name: string; config: any }> = [];
  private idx = 0;

  addSender(sender: { id: string; name: string; config?: any }) {
    this.senders.push({ ...sender, config: sender.config ?? {} });
  }

  next() {
    if (this.senders.length === 0) return null;
    const s = this.senders[this.idx % this.senders.length];
    this.idx += 1;
    return s;
  }
}

export default {
  sendEmail,
  sendWithRetry,
  SenderPool,
};
