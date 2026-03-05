import { NextRequest, NextResponse } from "next/server";
import {
  getEmailQueue,
  getEmailQueueStats,
  insertEmailQueue,
  updateEmailQueueStatus,
  deleteEmailQueue,
} from "@/lib/db";
import { getUserUid } from "@/lib/verify-auth";
import { checkRateLimit, emailQueuePostLimit } from "@/lib/rate-limiter";
import { EmailQueueInputSchema, validateInput } from "@/lib/validators";

// GET - Fetch all email queue items with filters (scoped to user)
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
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;

    // Build filters only with provided params, always scoped to user
    const filters: Record<string, string> = { firebaseUid: uid };
    if (status) filters.status = status;
    if (search) filters.search = search;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    // Fetch items with filters (scoped to user)
    const items = await getEmailQueue(filters);

    // Get statistics (scoped to user)
    const stats = await getEmailQueueStats(uid);

    return NextResponse.json(
      { success: true, data: items, stats },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to fetch email queue:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch email queue" },
      { status: 500 }
    );
  }
}

// POST - Add new item to queue (per-user limit: 100)
export async function POST(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Rate limiting: 20 req/min per user
    const limitResponse = checkRateLimit("/api/email-queue:POST", uid, emailQueuePostLimit);
    if (limitResponse) return limitResponse;

    const body = await request.json();

    // Validate input with Zod
    const validation = validateInput(EmailQueueInputSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    const { recipientEmail, recipientName, subject, message, certificateImage } = validation.data;

    // Check per-user queue size limit (100 per user)
    const stats = await getEmailQueueStats(uid);
    if (stats.total >= 100) {
      return NextResponse.json(
        {
          success: false,
          error: "Queue limit reached",
          message:
            "Maximum 100 emails allowed in queue per user. Please send or delete existing emails first.",
          currentTotal: stats.total,
          limit: 100,
        },
        { status: 429 } // 429 Too Many Requests
      );
    }

    const result = await insertEmailQueue({
      firebaseUid: uid,
      recipientEmail,
      recipientName,
      subject,
      message,
      certificateImage,
    });

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    console.error("Failed to add to queue:", error);
    return NextResponse.json(
      { success: false, error: "Failed to add to queue" },
      { status: 500 }
    );
  }
}

// DELETE - Remove item from queue (verifies ownership)
export async function DELETE(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Try to read ID from request body first (tests send JSON body)
    let id: string | null = null;
    try {
      const body = await request.json();
      if (body && body.id) {
        id = String(body.id);
      }
    } catch {
      // ignore body parse errors and fall back to query param
    }

    if (!id) {
      const { searchParams } = new URL(request.url);
      id = searchParams.get("id");
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing required field: id" },
        { status: 400 }
      );
    }

    await deleteEmailQueue(parseInt(id, 10), uid);

    return NextResponse.json(
      { success: true, message: "Item deleted" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to delete item:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete item" },
      { status: 500 }
    );
  }
}

// PATCH - Update item status (verifies ownership)
export async function PATCH(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, status, errorMessage, sentAt } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await updateEmailQueueStatus({
      id,
      status,
      errorMessage,
      sentAt,
      firebaseUid: uid,
    });

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    console.error("Failed to update item:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update item" },
      { status: 500 }
    );
  }
}
