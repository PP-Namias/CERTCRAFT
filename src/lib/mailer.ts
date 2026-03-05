// src/lib/mailer.ts
// Direct Gmail SMTP email sending via nodemailer
// Falls back to n8n webhook if user has no SMTP settings configured

import nodemailer from "nodemailer";
import { getSmtpSettings } from "@/lib/db";
import { decrypt } from "@/lib/encryption";
import { generateCertificateEmail } from "@/lib/email-template";

const CERTIFICATE_CID = "certificate@certcraft";

export interface SendEmailOptions {
  firebaseUid: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  certificateImage: string; // base64 PNG (with or without data:image/png;base64, prefix)
}

export interface SendEmailResult {
  success: boolean;
  method: "smtp" | "n8n" | "none";
  error?: string;
  messageId?: string;
}

/**
 * Classify Gmail-specific SMTP errors for user-friendly messages.
 */
function classifySmtpError(error: Error): string {
  const msg = error.message.toLowerCase();

  if (msg.includes("invalid login") || msg.includes("authentication")) {
    return "Gmail authentication failed. Check your email and App Password. Make sure 2-Step Verification is enabled and you are using a valid App Password.";
  }
  if (msg.includes("too many") || msg.includes("rate") || msg.includes("quota")) {
    return "Gmail rate limit exceeded. Free accounts can send approximately 100 emails per day. Try again later.";
  }
  if (
    msg.includes("blocked") ||
    msg.includes("suspended") ||
    msg.includes("disabled")
  ) {
    return "Your Gmail account may be blocked from sending. Check your Google Account for security alerts.";
  }
  if (msg.includes("timeout") || msg.includes("timed out")) {
    return "Connection to Gmail timed out. Check your network connection and try again.";
  }
  if (msg.includes("self signed") || msg.includes("certificate")) {
    return "TLS certificate error. This may be a network or firewall issue.";
  }

  return `SMTP error: ${error.message}`;
}

/**
 * Strip the data URI prefix from a base64 image string.
 * Returns raw base64 content.
 */
function stripBase64Prefix(base64: string): string {
  const commaIndex = base64.indexOf(",");
  if (commaIndex !== -1) {
    return base64.substring(commaIndex + 1);
  }
  return base64;
}

/**
 * Send a certificate email using the user's SMTP settings.
 * Returns a result indicating success/failure and the method used.
 */
export async function sendCertificateEmail(
  options: SendEmailOptions
): Promise<SendEmailResult> {
  const {
    firebaseUid,
    recipientEmail,
    recipientName,
    subject,
    message,
    certificateImage,
  } = options;

  // 1. Try to get user's SMTP settings
  let smtpSettings;
  try {
    smtpSettings = await getSmtpSettings(firebaseUid);
  } catch (error) {
    console.error("Failed to retrieve SMTP settings:", error);
    // Fall through to n8n fallback
  }

  // 2. If user has SMTP settings, send directly
  if (smtpSettings) {
    try {
      // Decrypt the stored password
      const password = decrypt(smtpSettings.smtpPass);

      // Create nodemailer transport
      const transporter = nodemailer.createTransport({
        host: smtpSettings.smtpHost,
        port: smtpSettings.smtpPort,
        secure: smtpSettings.smtpPort === 465,
        auth: {
          user: smtpSettings.smtpUser,
          pass: password,
        },
        tls: {
          rejectUnauthorized: true,
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 30000,
      });

      // Generate HTML email body
      const html = generateCertificateEmail({
        recipientName,
        subject,
        message,
        senderName: smtpSettings.fromName,
        certificateCid: CERTIFICATE_CID,
      });

      // Prepare the raw base64 image content (strip data URI prefix if present)
      const rawBase64 = stripBase64Prefix(certificateImage);

      // Send email with certificate as inline image and attachment
      const info = await transporter.sendMail({
        from: `"${smtpSettings.fromName}" <${smtpSettings.smtpUser}>`,
        to: recipientEmail,
        subject,
        html,
        attachments: [
          {
            // Inline image referenced by CID in the HTML template
            filename: "certificate.png",
            content: rawBase64,
            encoding: "base64",
            cid: CERTIFICATE_CID,
            contentType: "image/png",
          },
          {
            // Downloadable attachment
            filename: `certificate-${recipientName.replace(/\s+/g, "-").toLowerCase()}.png`,
            content: rawBase64,
            encoding: "base64",
            contentType: "image/png",
          },
        ],
      });

      return {
        success: true,
        method: "smtp",
        messageId: info.messageId,
      };
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? classifySmtpError(error)
          : String(error);
      console.error("SMTP send failed:", errMsg);

      // Do NOT fall through to n8n if user explicitly configured SMTP
      // Return the error so the user can fix their settings
      return {
        success: false,
        method: "smtp",
        error: errMsg,
      };
    }
  }

  // 3. No SMTP settings -- try n8n webhook as fallback
  const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
  if (n8nWebhookUrl) {
    try {
      const payload = {
        recipient_email: recipientEmail,
        recipient_name: recipientName,
        certificate_image: certificateImage,
        subject,
        message,
        timestamp: new Date().toISOString(),
      };

      const response = await fetch(n8nWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        return {
          success: true,
          method: "n8n",
        };
      } else {
        const errorText = await response.text().catch(() => "Unknown error");
        return {
          success: false,
          method: "n8n",
          error: `n8n webhook error (${response.status}): ${errorText}`,
        };
      }
    } catch (error) {
      return {
        success: false,
        method: "n8n",
        error: `n8n network error: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  // 4. Neither SMTP nor n8n configured
  return {
    success: false,
    method: "none",
    error:
      "Email sending not configured. Please set up your Gmail SMTP credentials in Settings, or configure N8N_WEBHOOK_URL.",
  };
}
