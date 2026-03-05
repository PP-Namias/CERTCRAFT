import { NextRequest, NextResponse } from "next/server";
import { insertEmailHistory } from "@/lib/db";
import { sendCertificateEmail } from "@/lib/mailer";
import { getUserUid } from "@/lib/verify-auth";
import { checkRateLimit, sendCertificateLimit, ipFallbackLimit } from "@/lib/rate-limiter";
import { SendCertificateInputSchema, validateInput } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const uid = getUserUid(request);
    const identifier = uid || request.headers.get("x-forwarded-for") || "unknown-ip";
    const limitResponse = checkRateLimit(
      "/api/send-certificate",
      identifier,
      uid ? sendCertificateLimit : ipFallbackLimit
    );
    if (limitResponse) return limitResponse;

    const body = await request.json();

    // Validate input with Zod
    const validation = validateInput(SendCertificateInputSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    // Normalize incoming field names (support both snake_case and camelCase)
    const email = body.email || body.recipient_email || body.recipientEmail;
    const subject = validation.data.subject;
    const message = validation.data.message;
    const certificateImage =
      body.certificateImage ||
      body.certificate_image ||
      body.certificate_image_base64 ||
      body.certificate;
    const recipientName =
      body.recipientName || body.recipient_name || body.recipient;

    // Get the authenticated user UID (set by middleware)
    const uidForSend = uid || "anonymous";

    // Send via SMTP (primary) or n8n (fallback) using the mailer module
    const result = await sendCertificateEmail({
      firebaseUid: uidForSend,
      recipientEmail: email,
      recipientName: recipientName || "Recipient",
      subject,
      message,
      certificateImage,
    });

    // Record in email_history regardless of outcome
    try {
      await insertEmailHistory({
        firebaseUid: uidForSend !== "anonymous" ? uidForSend : "",
        recipientEmail: email,
        recipientName: recipientName || "Recipient",
        subject,
        message,
        certificateImage,
        status: result.success ? "sent" : "failed",
        method: result.method || "smtp",
        errorMessage: result.error || null,
        providerResponse: result.messageId
          ? JSON.stringify({ messageId: result.messageId, method: result.method })
          : null,
        senderId: uidForSend !== "anonymous" ? uidForSend : null,
      });
    } catch (historyError) {
      console.error("Failed to record email history:", historyError);
    }

    if (!result.success) {
      const statusCode = result.error?.includes("rate limit") ? 429 : 500;
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Failed to send email",
          method: result.method,
        },
        { status: statusCode }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Certificate sent successfully",
        method: result.method,
        messageId: result.messageId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Send certificate error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to send certificate",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
