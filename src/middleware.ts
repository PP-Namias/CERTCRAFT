// src/middleware.ts
// Next.js middleware for route protection
// Runs in Edge Runtime -- uses lightweight JWT decode (NOT firebase-admin)
// Full cryptographic verification happens in API route handlers via verify-auth.ts

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Public page routes that do not require authentication
const PUBLIC_PAGE_ROUTES = ["/", "/login", "/tutorials"];

// Public API routes that do not require authentication
const PUBLIC_API_ROUTES = ["/api/health", "/api/update-status"];

/**
 * Check if a pathname matches a public route.
 */
function isPublicRoute(pathname: string): boolean {
  // Exact match for page routes
  if (PUBLIC_PAGE_ROUTES.includes(pathname)) {
    return true;
  }

  // Prefix match for API routes (e.g., /api/health/detailed)
  if (PUBLIC_API_ROUTES.some((route) => pathname.startsWith(route))) {
    return true;
  }

  return false;
}

/**
 * Check if the pathname is an API route.
 */
function isApiRoute(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

/**
 * Decode a JWT payload without cryptographic verification.
 * This is a lightweight check suitable for Edge Runtime.
 * Full verification is done by firebase-admin in API route handlers.
 */
function decodeJwtPayload(
  token: string
): { sub?: string; user_id?: string; email?: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }
    // Base64url decode the payload (second part)
    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

// Maximum request body size in bytes (5 MB for certificate images)
const MAX_BODY_SIZE = 5 * 1024 * 1024;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes without any auth check
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // Handle API routes: require Authorization: Bearer <token>
  if (isApiRoute(pathname)) {
    // Enforce request body size limit for mutating requests
    const contentLength = request.headers.get("Content-Length");
    if (
      contentLength &&
      parseInt(contentLength, 10) > MAX_BODY_SIZE &&
      ["POST", "PUT", "PATCH"].includes(request.method)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Request body too large. Maximum size is ${MAX_BODY_SIZE / (1024 * 1024)} MB`,
        },
        { status: 413 }
      );
    }

    const authHeader = request.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7); // "Bearer ".length === 7
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Invalid token format" },
        { status: 401 }
      );
    }

    // Decode JWT payload to extract user ID (lightweight, no crypto verification)
    const payload = decodeJwtPayload(token);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Malformed token" },
        { status: 401 }
      );
    }

    const uid = payload.sub || payload.user_id;
    if (!uid) {
      return NextResponse.json(
        { success: false, error: "Invalid token: missing user identifier" },
        { status: 401 }
      );
    }

    // Pass the decoded UID to downstream API route handlers via request header
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-uid", uid);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Handle protected page routes: check for session cookie
  const sessionToken = request.cookies.get("__session")?.value;

  if (!sessionToken) {
    // No session cookie -- redirect to login with return URL
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Decode session token to do a basic validity check
  const payload = decodeJwtPayload(sessionToken);
  if (!payload || !(payload.sub || payload.user_id)) {
    // Invalid session -- clear cookie and redirect to login
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("__session");
    return response;
  }

  return NextResponse.next();
}

// Matcher: apply middleware to all routes except static assets, images, and Next.js internals
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - Static assets (svg, png, jpg, jpeg, gif, webp, ico)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
