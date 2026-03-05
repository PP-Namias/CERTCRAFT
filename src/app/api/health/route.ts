// src/app/api/health/route.ts
// Public health check endpoint for monitoring and diagnostics
// Returns DB connection, Firebase config, SMTP config (if authenticated), and system info

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { testConnection } from "@/lib/db";
import { getSmtpSettings } from "@/lib/db";
import { getUserUid } from "@/lib/verify-auth";

interface HealthCheck {
  name: string;
  status: "healthy" | "degraded" | "unhealthy";
  responseTimeMs: number;
  details?: string;
}

export async function GET(request: NextRequest) {
  const checks: HealthCheck[] = [];
  const startTime = Date.now();

  // 1. Database check
  const dbStart = Date.now();
  try {
    const dbOk = await testConnection();
    checks.push({
      name: "database",
      status: dbOk ? "healthy" : "unhealthy",
      responseTimeMs: Date.now() - dbStart,
      details: dbOk ? "Connected" : "Connection failed",
    });
  } catch (error) {
    checks.push({
      name: "database",
      status: "unhealthy",
      responseTimeMs: Date.now() - dbStart,
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }

  // 2. Firebase config check (just verify env vars are set)
  const fbStart = Date.now();
  const firebaseConfigured =
    !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const firebaseAdminConfigured =
    !!process.env.FIREBASE_ADMIN_PROJECT_ID ||
    !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  checks.push({
    name: "firebase",
    status: firebaseConfigured ? "healthy" : "unhealthy",
    responseTimeMs: Date.now() - fbStart,
    details: firebaseConfigured
      ? `Project: ${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "configured"}`
      : "Firebase environment variables missing",
  });

  checks.push({
    name: "firebase_admin",
    status: firebaseAdminConfigured ? "healthy" : "degraded",
    responseTimeMs: 0,
    details: firebaseAdminConfigured
      ? "Admin SDK configured"
      : "Admin SDK not configured (auth verification disabled)",
  });

  // 3. SMTP status (only if authenticated)
  const uid = getUserUid(request);
  if (uid) {
    const smtpStart = Date.now();
    try {
      const settings = await getSmtpSettings(uid);
      if (settings) {
        checks.push({
          name: "smtp",
          status: settings.isVerified ? "healthy" : "degraded",
          responseTimeMs: Date.now() - smtpStart,
          details: settings.isVerified
            ? `Verified: ${settings.smtpUser}`
            : `Configured but unverified: ${settings.smtpUser}`,
        });
      } else {
        checks.push({
          name: "smtp",
          status: "degraded",
          responseTimeMs: Date.now() - smtpStart,
          details: "No SMTP settings configured for this user",
        });
      }
    } catch (error) {
      checks.push({
        name: "smtp",
        status: "unhealthy",
        responseTimeMs: Date.now() - smtpStart,
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  // 4. n8n webhook check (just verify env var)
  const n8nConfigured = !!process.env.N8N_WEBHOOK_URL;
  checks.push({
    name: "n8n_webhook",
    status: n8nConfigured ? "healthy" : "degraded",
    responseTimeMs: 0,
    details: n8nConfigured
      ? "Webhook URL configured"
      : "Not configured (SMTP-only mode)",
  });

  // Determine overall health
  const hasUnhealthy = checks.some((c) => c.status === "unhealthy");
  const hasDegraded = checks.some((c) => c.status === "degraded");
  const overallStatus = hasUnhealthy
    ? "unhealthy"
    : hasDegraded
      ? "degraded"
      : "healthy";

  const response = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    version: "0.1.0",
    uptime: process.uptime(),
    totalResponseTimeMs: Date.now() - startTime,
    checks,
  };

  return NextResponse.json(response, {
    status: hasUnhealthy ? 503 : 200,
  });
}
