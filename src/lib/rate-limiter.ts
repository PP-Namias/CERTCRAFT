/**
 * In-memory sliding window rate limiter.
 *
 * Tracks request counts per key (userId or IP) within a configurable
 * time window. Returns HTTP 429 with Retry-After header when exceeded.
 *
 * For production with multiple instances, replace with Redis-backed limiter.
 */

import { NextResponse } from "next/server";

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

interface RateLimitConfig {
  /** Maximum number of requests allowed within the window. */
  maxRequests: number;
  /** Window duration in milliseconds (default: 60_000 = 1 minute). */
  windowMs?: number;
}

// Global store keyed by "route:identifier" (e.g. "/api/send-certificate:uid123")
const store = new Map<string, RateLimitEntry>();

// Cleanup interval: purge expired entries every 5 minutes
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function startCleanup(windowMs: number) {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now - entry.windowStart > windowMs * 2) {
        store.delete(key);
      }
    }
  }, CLEANUP_INTERVAL_MS);
  // Allow process to exit even if timer is running
  if (typeof cleanupTimer === "object" && "unref" in cleanupTimer) {
    cleanupTimer.unref();
  }
}

/**
 * Check rate limit for a given key. Returns null if allowed,
 * or a NextResponse (429) if limit is exceeded.
 */
export function checkRateLimit(
  routeKey: string,
  identifier: string,
  config: RateLimitConfig
): NextResponse | null {
  const windowMs = config.windowMs ?? 60_000;
  const compositeKey = `${routeKey}:${identifier}`;
  const now = Date.now();

  startCleanup(windowMs);

  const entry = store.get(compositeKey);

  if (!entry || now - entry.windowStart > windowMs) {
    // New window
    store.set(compositeKey, { count: 1, windowStart: now });
    return null;
  }

  entry.count++;

  if (entry.count > config.maxRequests) {
    const retryAfterSec = Math.ceil(
      (entry.windowStart + windowMs - now) / 1000
    );
    return NextResponse.json(
      {
        success: false,
        error: "Too many requests. Please try again later.",
        retryAfter: retryAfterSec,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
        },
      }
    );
  }

  return null;
}

// ========== Pre-configured route limiters ==========

/** /api/send-certificate -- 10 req/min per user */
export const sendCertificateLimit: RateLimitConfig = {
  maxRequests: 10,
  windowMs: 60_000,
};

/** /api/batch-send -- 2 req/min per user */
export const batchSendLimit: RateLimitConfig = {
  maxRequests: 2,
  windowMs: 60_000,
};

/** /api/email-queue POST -- 20 req/min per user */
export const emailQueuePostLimit: RateLimitConfig = {
  maxRequests: 20,
  windowMs: 60_000,
};

/** /api/smtp-settings -- 5 req/min per user */
export const smtpSettingsLimit: RateLimitConfig = {
  maxRequests: 5,
  windowMs: 60_000,
};

/** Fallback for unauthenticated / IP-based -- 30 req/min */
export const ipFallbackLimit: RateLimitConfig = {
  maxRequests: 30,
  windowMs: 60_000,
};
