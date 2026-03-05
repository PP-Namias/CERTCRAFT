// src/lib/verify-auth.ts
// Server-side auth verification helper for API routes
// Uses Firebase Admin SDK to fully verify ID tokens

import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "./firebase-admin";

export interface AuthenticatedUser {
  uid: string;
  email?: string;
}

export interface AuthResult {
  authenticated: true;
  user: AuthenticatedUser;
}

export interface AuthError {
  authenticated: false;
  response: NextResponse;
}

/**
 * Verify the request is authenticated using Firebase ID token.
 *
 * Checks for the token in two places (in order):
 * 1. x-user-uid header (set by middleware after basic JWT decode)
 * 2. Authorization: Bearer <token> header (direct verification)
 *
 * For API routes, the middleware already does a basic JWT decode and sets
 * x-user-uid. This function can optionally do a full firebase-admin
 * verification for extra security.
 *
 * @param request - The incoming NextRequest
 * @param options - Options for verification
 * @returns AuthResult on success, AuthError on failure
 */
export async function verifyAuth(
  request: NextRequest,
  options: { fullVerify?: boolean } = {}
): Promise<AuthResult | AuthError> {
  const { fullVerify = false } = options;

  // First check if middleware already decoded the UID
  const middlewareUid = request.headers.get("x-user-uid");

  if (middlewareUid && !fullVerify) {
    return {
      authenticated: true,
      user: { uid: middlewareUid },
    };
  }

  // Extract token from Authorization header
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      authenticated: false,
      response: NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const token = authHeader.split("Bearer ")[1];
  if (!token) {
    return {
      authenticated: false,
      response: NextResponse.json(
        { success: false, error: "Invalid token format" },
        { status: 401 }
      ),
    };
  }

  try {
    // Full verification via Firebase Admin SDK
    const decodedToken = await verifyIdToken(token);
    return {
      authenticated: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email,
      },
    };
  } catch (error) {
    console.error("Token verification failed:", error);
    return {
      authenticated: false,
      response: NextResponse.json(
        { success: false, error: "Invalid or expired token" },
        { status: 401 }
      ),
    };
  }
}

/**
 * Extract the authenticated user UID from the request.
 * Returns the UID from the x-user-uid header set by middleware,
 * or null if not authenticated.
 */
export function getUserUid(request: NextRequest): string | null {
  return request.headers.get("x-user-uid");
}
