// src/lib/api-client.ts
// Authenticated fetch wrapper for API requests
// Automatically attaches Firebase ID token as Bearer token

import { auth } from "./firebase";

/**
 * Get the current Firebase ID token for use in API requests.
 * Returns null if the user is not authenticated or if called server-side.
 */
async function getToken(): Promise<string | null> {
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
 * Fetch wrapper that automatically includes Firebase auth token.
 * Use this instead of raw fetch() when calling protected API endpoints.
 *
 * @param url - The URL to fetch (typically /api/...)
 * @param options - Standard fetch options (method, body, etc.)
 * @returns The fetch Response
 */
export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getToken();

  const headers = new Headers(options.headers || {});

  // Set default content type if not already set and body exists
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  // Add auth token if available
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

/**
 * Get authorization headers for use in custom fetch calls.
 * Useful when you need to construct headers manually.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}
