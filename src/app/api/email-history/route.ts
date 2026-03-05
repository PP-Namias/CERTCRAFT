// src/app/api/email-history/route.ts
// API route for viewing email send history (read-only, scoped to user)

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getEmailHistory } from "@/lib/db";
import { getUserUid } from "@/lib/verify-auth";

/**
 * GET /api/email-history
 * Returns the authenticated user's email send history (most recent first).
 * Query params: limit (default 50, max 200), offset (default 0)
 */
export async function GET(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(
      parseInt(searchParams.get("limit") || "50", 10) || 50,
      200
    );
    const offset = parseInt(searchParams.get("offset") || "0", 10) || 0;

    const history = await getEmailHistory(uid, { limit, offset });

    return NextResponse.json(
      { success: true, data: history, count: history.length },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/email-history error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch email history",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
