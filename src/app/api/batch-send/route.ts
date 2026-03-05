import { NextRequest, NextResponse } from "next/server";
import { updateEmailQueueStatus, getEmailQueue } from "@/lib/db";
import { sendCertificateEmail } from "@/lib/mailer";
import { getUserUid } from "@/lib/verify-auth";
import { checkRateLimit, batchSendLimit } from "@/lib/rate-limiter";
import { BatchSendInputSchema, validateInput } from "@/lib/validators";

// 1-second delay between sends to respect Gmail rate limits
const SEND_DELAY_MS = 1000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Rate limiting: 2 req/min per user
    const limitResponse = checkRateLimit("/api/batch-send", uid, batchSendLimit);
    if (limitResponse) return limitResponse;

    const body = await request.json();

    // Validate input with Zod
    const validation = validateInput(BatchSendInputSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    const { ids } = validation.data;

    // Fetch items scoped to the authenticated user
    const allUserItems = await getEmailQueue({ firebaseUid: uid, limit: 200 });
    const items = allUserItems.filter((item: { id: number }) =>
      ids.includes(item.id)
    );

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
          firebaseUid: uid,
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
            firebaseUid: uid,
          });
          results.success++;
        } else {
          await updateEmailQueueStatus({
            id: item.id,
            status: "failed",
            errorMessage: sendResult.error || "Unknown error",
            firebaseUid: uid,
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
          firebaseUid: uid,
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
