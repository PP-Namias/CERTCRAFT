// src/lib/auth-session.ts
// Client-side session cookie management for middleware page route protection
// Syncs Firebase auth state to a __session cookie that middleware can read
"use client";

import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";

const SESSION_COOKIE_NAME = "__session";

/**
 * Set the session cookie with the Firebase ID token.
 * Uses a secure, same-site cookie for middleware to read.
 */
function setSessionCookie(token: string): void {
  // Set cookie with reasonable defaults:
  // - path=/ so middleware can read it on all routes
  // - SameSite=Lax for CSRF protection while allowing navigation
  // - Secure in production (HTTPS)
  const isSecure =
    typeof window !== "undefined" && window.location.protocol === "https:";
  const secureFlag = isSecure ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE_NAME}=${token}; path=/; SameSite=Lax; max-age=3600${secureFlag}`;
}

/**
 * Clear the session cookie on logout.
 */
function clearSessionCookie(): void {
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0`;
}

/**
 * Initialize session sync: listens to Firebase auth state changes
 * and keeps the __session cookie in sync.
 * Call this once in a top-level client component (e.g., layout or provider).
 *
 * Returns an unsubscribe function.
 */
export function initSessionSync(): () => void {
  if (typeof window === "undefined" || !auth) {
    return () => {};
  }

  const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      try {
        const token = await firebaseUser.getIdToken();
        setSessionCookie(token);
      } catch (error) {
        console.error("Failed to get ID token for session cookie:", error);
        clearSessionCookie();
      }
    } else {
      clearSessionCookie();
    }
  });

  // Also refresh the token periodically (Firebase ID tokens expire after 1 hour)
  const refreshInterval = setInterval(async () => {
    if (auth?.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken(true); // force refresh
        setSessionCookie(token);
      } catch (error) {
        console.error("Failed to refresh session token:", error);
      }
    }
  }, 50 * 60 * 1000); // Refresh every 50 minutes (before 60-min expiry)

  return () => {
    unsubscribe();
    clearInterval(refreshInterval);
  };
}

/**
 * Get the current Firebase ID token for use in API requests.
 * Returns null if the user is not authenticated.
 */
export async function getAuthToken(): Promise<string | null> {
  if (typeof window === "undefined" || !auth?.currentUser) {
    return null;
  }

  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

/**
 * Create headers with Authorization bearer token for API requests.
 * Use this when calling protected API endpoints from the client.
 */
export async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}
