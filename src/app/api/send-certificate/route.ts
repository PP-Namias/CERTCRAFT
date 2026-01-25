import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    // Normalize incoming field names (support both snake_case from external clients and camelCase used internally)
    const email = body.email || body.recipient_email || body.recipientEmail;
    const subject = body.subject;
    const message = body.message;
    const certificateImage = body.certificateImage || body.certificate_image || body.certificate_image_base64 || body.certificate;
    const recipientName = body.recipientName || body.recipient_name || body.recipient;

    // Optional: Customizable email branding (for n8n)
    const email_header_title = body.email_header_title || body.emailHeaderTitle;
    const email_header_subtitle = body.email_header_subtitle || body.emailHeaderSubtitle;
    const email_footer_company = body.email_footer_company || body.emailFooterCompany;
    const email_footer_dept = body.email_footer_dept || body.emailFooterDept;
    const email_sender_name = body.email_sender_name || body.emailSenderName;
    const primary_color = body.primary_color || body.primaryColor;
    const secondary_color = body.secondary_color || body.secondaryColor;
    const accent_color = body.accent_color || body.accentColor;
    const highlight_color = body.highlight_color || body.highlightColor;

    // Validation
    if (!email || !subject || !message || !certificateImage) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Get n8n webhook URL from environment variables
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!n8nWebhookUrl) {
      console.error("N8N_WEBHOOK_URL not configured");
      return NextResponse.json(
        { success: false, error: "N8N_WEBHOOK_URL not configured" },
        { status: 500 }
      );
    }

    // Prepare payload for n8n webhook (matching n8n code format)
    const payload: any = {
      recipient_email: email,
      recipient_name: recipientName || "Recipient",
      certificate_image: certificateImage,
      subject: subject,
      message: message,
      timestamp: new Date().toISOString(),
    };

    // Add optional branding fields if provided (for customizable emails)
    if (email_header_title) payload.email_header_title = email_header_title;
    if (email_header_subtitle)
      payload.email_header_subtitle = email_header_subtitle;
    if (email_footer_company)
      payload.email_footer_company = email_footer_company;
    if (email_footer_dept) payload.email_footer_dept = email_footer_dept;
    if (email_sender_name) payload.email_sender_name = email_sender_name;
    if (primary_color) payload.primary_color = primary_color;
    if (secondary_color) payload.secondary_color = secondary_color;
    if (accent_color) payload.accent_color = accent_color;
    if (highlight_color) payload.highlight_color = highlight_color;

    // Send data to n8n webhook
    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!n8nResponse.ok) {
      // Try to read response text or json if available
      let errorText = '';
      try {
        if (typeof n8nResponse.text === 'function') {
          errorText = await n8nResponse.text();
        } else if (typeof n8nResponse.json === 'function') {
          const jsonErr = await n8nResponse.json();
          errorText = typeof jsonErr === 'string' ? jsonErr : JSON.stringify(jsonErr);
        }
      } catch (e) {
        errorText = n8nResponse.statusText || 'Unknown error from n8n';
      }
      console.error("n8n webhook error:", errorText);
      return NextResponse.json(
        { success: false, error: "n8n webhook failed", details: errorText },
        { status: 500 }
      );
    }

    // n8n webhook may return empty response or JSON
    let result = null;
    try {
      if (typeof n8nResponse.text === 'function') {
        const responseText = await n8nResponse.text();
        if (responseText) {
          try {
            result = JSON.parse(responseText);
          } catch (e) {
            // Response is not JSON, that's okay
            result = { message: responseText };
          }
        }
      } else if (typeof n8nResponse.json === 'function') {
        result = await n8nResponse.json();
      }
    } catch (e) {
      // ignore parsing errors
    }

    return NextResponse.json(
      {
        success: true,
        message: "Certificate sent successfully",
        data: result,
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
