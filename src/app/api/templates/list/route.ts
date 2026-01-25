// src/app/api/templates/list/route.ts
import { NextResponse } from "next/server";
import { getAllTemplates, TEMPLATE_METADATA } from "@/lib/templates-config";

/**
 * GET /api/templates/list
 * Returns all available certificate templates
 */
export async function GET() {
  try {
    const templates = getAllTemplates();
    const metadata = TEMPLATE_METADATA;

    return NextResponse.json({
      success: true,
      data: {
        templates,
        metadata,
        count: templates.length,
      },
    });
  } catch (error) {
    console.error("Error fetching templates:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch templates",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
