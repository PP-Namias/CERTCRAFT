/**
 * Zod validation schemas for all API inputs.
 * Provides strict runtime type checking with descriptive error messages.
 */

import { z } from "zod/v4";

// ========== Helpers ==========

/** Strict email validation (stricter than basic regex). */
const emailSchema = z.email("Invalid email address format");

/** Strip HTML tags to prevent XSS in plain-text fields. */
function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, "").trim();
}

/** Validate that a string is a base64 data URL and under maxBytes. */
function base64DataUrl(maxBytes: number) {
  return z
    .string()
    .refine(
      (v) => v.startsWith("data:image/"),
      "Must be a base64 data URL starting with data:image/"
    )
    .refine((v) => {
      // Rough size estimate: base64 encodes ~4/3 of original bytes
      const base64Part = v.split(",")[1];
      if (!base64Part) return false;
      const sizeBytes = Math.ceil(base64Part.length * 0.75);
      return sizeBytes <= maxBytes;
    }, `Image exceeds maximum size of ${Math.round(maxBytes / 1024 / 1024)}MB`);
}

// 5 MB limit for certificate images
const certificateImageSchema = base64DataUrl(5 * 1024 * 1024);

// ========== API Input Schemas ==========

/**
 * POST /api/email-queue
 */
export const EmailQueueInputSchema = z.object({
  recipientEmail: emailSchema,
  recipientName: z
    .string()
    .min(1, "Recipient name is required")
    .max(200, "Recipient name must be 200 characters or less")
    .transform(stripHtml),
  subject: z
    .string()
    .min(1, "Subject is required")
    .max(200, "Subject must be 200 characters or less")
    .transform(stripHtml),
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message must be 2000 characters or less")
    .transform(stripHtml),
  certificateImage: certificateImageSchema,
});

export type EmailQueueInput = z.infer<typeof EmailQueueInputSchema>;

/**
 * POST /api/smtp-settings
 */
export const SmtpSettingsInputSchema = z.object({
  smtpUser: emailSchema,
  smtpPass: z
    .string()
    .min(1, "SMTP password / App Password is required")
    .max(200, "Password too long"),
  fromName: z
    .string()
    .min(1, "Display name is required")
    .max(100, "Display name must be 100 characters or less")
    .transform(stripHtml),
  smtpHost: z.string().max(253).optional(),
  smtpPort: z.coerce.number().int().min(1).max(65535).optional(),
});

export type SmtpSettingsInput = z.infer<typeof SmtpSettingsInputSchema>;

/**
 * POST /api/send-certificate
 */
export const SendCertificateInputSchema = z.object({
  email: z.string().optional(),
  recipient_email: z.string().optional(),
  recipientEmail: z.string().optional(),
  subject: z
    .string()
    .min(1, "Subject is required")
    .max(200, "Subject must be 200 characters or less")
    .transform(stripHtml),
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message must be 2000 characters or less")
    .transform(stripHtml),
  certificateImage: z.string().optional(),
  certificate_image: z.string().optional(),
  certificate_image_base64: z.string().optional(),
  certificate: z.string().optional(),
  recipientName: z.string().optional(),
  recipient_name: z.string().optional(),
  recipient: z.string().optional(),
}).refine(
  (data) => {
    const email = data.email || data.recipient_email || data.recipientEmail;
    return !!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },
  { message: "A valid email address is required (email, recipient_email, or recipientEmail)" }
).refine(
  (data) => {
    const img = data.certificateImage || data.certificate_image || data.certificate_image_base64 || data.certificate;
    return !!img;
  },
  { message: "Certificate image is required" }
);

export type SendCertificateInput = z.infer<typeof SendCertificateInputSchema>;

/**
 * POST /api/batch-send
 */
export const BatchSendInputSchema = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1, "At least one item ID is required")
    .max(50, "Maximum 50 emails can be sent at once"),
});

export type BatchSendInput = z.infer<typeof BatchSendInputSchema>;

/**
 * Batch recipient schema (for JSON file upload validation).
 */
export const BatchRecipientSchema = z.object({
  name: z.string().min(1, "Recipient name is required"),
  email: emailSchema,
  title: z.string().optional(),
  date: z.string().optional(),
  customFields: z.record(z.string(), z.string()).optional(),
});

export type BatchRecipientInput = z.infer<typeof BatchRecipientSchema>;

// ========== Validation Helper ==========

/**
 * Parse and validate input against a Zod schema.
 * Returns { success: true, data } or { success: false, errors }.
 */
export function validateInput<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    return `${path}${issue.message}`;
  });
  return { success: false, errors };
}
