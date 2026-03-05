// src/lib/email-template.ts
// Professional HTML email template for certificate delivery
// Responsive design compatible with Gmail, Outlook, and Apple Mail

/**
 * Generate an HTML email body for certificate delivery.
 * The certificate image is referenced via CID (Content-ID) for inline display
 * and also attached as a downloadable PNG.
 */
export function generateCertificateEmail(options: {
  recipientName: string;
  subject: string;
  message: string;
  senderName?: string;
  certificateCid?: string; // Content-ID for inline image (e.g., "certificate@certcraft")
}): string {
  const {
    recipientName,
    subject,
    message,
    senderName = "CertCraft",
    certificateCid = "certificate@certcraft",
  } = options;

  // Escape HTML entities to prevent XSS in email content
  const esc = (str: string) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  // Convert newlines in message to <br> tags
  const messageHtml = esc(message).replace(/\n/g, "<br>");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${esc(subject)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <!-- Wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f7;">
    <tr>
      <td align="center" style="padding: 24px 16px;">
        <!-- Container -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 32px 24px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; letter-spacing: -0.02em;">
                Certificate Delivery
              </h1>
              <p style="margin: 8px 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">
                from ${esc(senderName)}
              </p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 32px 24px 16px;">
              <p style="margin: 0; color: #1a1a2e; font-size: 16px; line-height: 1.6;">
                Dear <strong>${esc(recipientName)}</strong>,
              </p>
            </td>
          </tr>

          <!-- Message -->
          <tr>
            <td style="padding: 0 24px 24px;">
              <p style="margin: 0; color: #4a4a68; font-size: 15px; line-height: 1.7;">
                ${messageHtml}
              </p>
            </td>
          </tr>

          <!-- Certificate Image -->
          <tr>
            <td style="padding: 0 24px 24px;">
              <div style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background-color: #fafafa;">
                <img
                  src="cid:${certificateCid}"
                  alt="Your Certificate"
                  width="552"
                  style="display: block; width: 100%; height: auto; border: 0;"
                />
              </div>
              <p style="margin: 12px 0 0; color: #9ca3af; font-size: 12px; text-align: center;">
                The certificate is also attached as a PNG file for download.
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 0 24px;">
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0;" />
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px; text-align: center;">
              <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5;">
                This certificate was generated and sent via CertCraft.
              </p>
              <p style="margin: 4px 0 0; color: #9ca3af; font-size: 11px;">
                If you did not expect this email, please contact the sender.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
