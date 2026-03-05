// src/app/api/smtp-settings/route.ts
// API route for managing user SMTP settings (Gmail App Password)
// Auth required -- users can only access their own settings

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getSmtpSettings,
  upsertSmtpSettings,
  deleteSmtpSettings,
} from "@/lib/db";
import { encrypt, decrypt, maskPassword } from "@/lib/encryption";
import { getUserUid } from "@/lib/verify-auth";
import nodemailer from "nodemailer";
import { checkRateLimit, smtpSettingsLimit } from "@/lib/rate-limiter";

/**
 * GET /api/smtp-settings
 * Returns the current user's SMTP settings (password masked).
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

    // Rate limiting: 5 req/min per user
    const limitResponse = checkRateLimit("/api/smtp-settings", uid, smtpSettingsLimit);
    if (limitResponse) return limitResponse;

    const settings = await getSmtpSettings(uid);
    if (!settings) {
      return NextResponse.json({
        success: true,
        data: null,
        configured: false,
      });
    }

    // Decrypt password to get last 4 chars for masking, then discard
    let maskedPassword = "****";
    try {
      const decryptedPass = decrypt(settings.smtpPass);
      maskedPassword = maskPassword(decryptedPass);
    } catch {
      // If decryption fails (key changed), still return settings
      maskedPassword = "****";
    }

    return NextResponse.json({
      success: true,
      data: {
        id: settings.id,
        smtpHost: settings.smtpHost,
        smtpPort: settings.smtpPort,
        smtpUser: settings.smtpUser,
        smtpPass: maskedPassword, // NEVER return real password
        fromName: settings.fromName,
        isVerified: settings.isVerified,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
      configured: true,
    });
  } catch (error) {
    console.error("GET /api/smtp-settings error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch SMTP settings",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/smtp-settings
 * Save/update SMTP settings. Validates and tests SMTP connection before saving.
 * Body: { smtpUser, smtpPass, fromName, smtpHost?, smtpPort? }
 */
export async function POST(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Rate limiting: 5 req/min per user
    const limitResponse = checkRateLimit("/api/smtp-settings", uid, smtpSettingsLimit);
    if (limitResponse) return limitResponse;

    const body = await request.json();
    const { smtpUser, smtpPass, fromName, smtpHost, smtpPort } = body;

    // Validate required fields
    if (!smtpUser || !smtpPass || !fromName) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: smtpUser, smtpPass, fromName",
        },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(smtpUser)) {
      return NextResponse.json(
        { success: false, error: "Invalid email address for smtpUser" },
        { status: 400 }
      );
    }

    // Validate Gmail App Password format (16 lowercase letters, may have spaces)
    const cleanedPass = smtpPass.replace(/\s/g, "");
    if (!/^[a-z]{16}$/.test(cleanedPass)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid Gmail App Password format. It should be 16 lowercase letters (spaces allowed). Generate one at https://myaccount.google.com/apppasswords",
        },
        { status: 400 }
      );
    }

    // Test SMTP connection before saving
    const host = smtpHost || "smtp.gmail.com";
    const port = smtpPort || 587;
    let isVerified = false;

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: cleanedPass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
      });

      await transporter.verify();
      isVerified = true;
    } catch (smtpError) {
      // Connection test failed -- still save but mark as unverified
      console.warn(
        "SMTP connection test failed:",
        smtpError instanceof Error ? smtpError.message : String(smtpError)
      );
      isVerified = false;
    }

    // Encrypt the password before storage
    const encryptedPass = encrypt(cleanedPass);

    // Upsert SMTP settings
    const result = await upsertSmtpSettings({
      firebaseUid: uid,
      smtpHost: host,
      smtpPort: port,
      smtpUser,
      smtpPass: encryptedPass,
      fromName,
      isVerified,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: result.id,
        smtpHost: result.smtpHost,
        smtpPort: result.smtpPort,
        smtpUser: result.smtpUser,
        smtpPass: maskPassword(cleanedPass),
        fromName: result.fromName,
        isVerified: result.isVerified,
      },
      verified: isVerified,
      message: isVerified
        ? "SMTP settings saved and connection verified"
        : "SMTP settings saved but connection test failed. Check your credentials.",
    });
  } catch (error) {
    console.error("POST /api/smtp-settings error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to save SMTP settings",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/smtp-settings
 * Remove the current user's SMTP settings.
 */
export async function DELETE(request: NextRequest) {
  try {
    const uid = getUserUid(request);
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Rate limiting: 5 req/min per user
    const limitResponse = checkRateLimit("/api/smtp-settings", uid, smtpSettingsLimit);
    if (limitResponse) return limitResponse;

    await deleteSmtpSettings(uid);

    return NextResponse.json({
      success: true,
      message: "SMTP settings deleted",
    });
  } catch (error) {
    console.error("DELETE /api/smtp-settings error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete SMTP settings",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
