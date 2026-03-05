import { NextRequest, NextResponse } from "next/server";
import { updateEmailQueueStatus } from "@/lib/db";
import { inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { emailQueue } from "@/lib/db/schema";
import { sendCertificateEmail } from "@/lib/mailer";
import { getUserUid } from "@/lib/verify-auth";

// 1-second delay between sends to respect Gmail rate limits
const SEND_DELAY_MS = 1000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: NextRequest) {
  try {
    const { ids } = await request.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "No items selected" }, { status: 400 });
    }

    // Limit batch size to 50 to prevent server overload
    if (ids.length > 50) {
      return NextResponse.json(
        {
          error: "Batch size limit exceeded",
          message: "Maximum 50 emails can be sent at once",
          requested: ids.length,
          limit: 50,
        },
        { status: 429 }
      );
    }

    // Get the authenticated user UID (set by middleware)
    const uid = getUserUid(request) || "anonymous";

    // Fetch items to send
    const items = await (db as any)
      .select()
      .from(emailQueue)
      .where(inArray(emailQueue.id, ids));

    const results = {
      success: 0,
      failed: 0,
      method: "unknown" as string,
      errors: [] as Array<{ id: number; error: string }>,
    };

    // Send each email with delay between sends
    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      try {
        // Update status to sending
        await updateEmailQueueStatus({
          id: item.id,
          status: "sending",
        });

        // Send via SMTP (primary) or n8n (fallback)
        const sendResult = await sendCertificateEmail({
          firebaseUid: uid,
          recipientEmail: item.recipientEmail,
          recipientName: item.recipientName,
          subject: item.subject,
          message: item.message,
          certificateImage: item.certificateImage,
        });

        results.method = sendResult.method;

        if (sendResult.success) {
          await updateEmailQueueStatus({
            id: item.id,
            status: "sent",
            sentAt: new Date().toISOString(),
          });
          results.success++;
        } else {
          await updateEmailQueueStatus({
            id: item.id,
            status: "failed",
            errorMessage: sendResult.error || "Unknown error",
          });
          results.failed++;
          results.errors.push({
            id: item.id,
            error: sendResult.error || "Unknown error",
          });
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        await updateEmailQueueStatus({
          id: item.id,
          status: "failed",
          errorMessage: `Send error: ${errorMsg}`,
        });
        results.failed++;
        results.errors.push({ id: item.id, error: errorMsg });
      }

      // Add delay between sends to respect rate limits (skip after last item)
      if (i < items.length - 1) {
        await delay(SEND_DELAY_MS);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Sent ${results.success}/${items.length} emails via ${results.method}`,
        results,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Batch send error:", error);
    return NextResponse.json(
      { error: "Failed to send emails" },
      { status: 500 }
    );
  }
}
