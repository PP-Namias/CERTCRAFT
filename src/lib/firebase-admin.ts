// src/lib/firebase-admin.ts
// Firebase Admin SDK for server-side token verification
// Used in API routes (Node.js runtime) -- NOT in Edge middleware

import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getAuth, type Auth, type DecodedIdToken } from "firebase-admin/auth";

let adminApp: App | undefined;
let adminAuth: Auth | undefined;

/**
 * Initialize and return Firebase Admin SDK instances.
 * Uses service account credentials from environment variables if available,
 * otherwise falls back to project ID only (limited functionality).
 */
function getFirebaseAdmin(): { app: App; auth: Auth } {
  if (adminApp && adminAuth) {
    return { app: adminApp, auth: adminAuth };
  }

  if (getApps().length > 0) {
    adminApp = getApps()[0];
    adminAuth = getAuth(adminApp);
    return { app: adminApp, auth: adminAuth };
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (
    process.env.FIREBASE_ADMIN_PRIVATE_KEY &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  ) {
    // Full service account credentials available
    adminApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(
          /\\n/g,
          "\n"
        ),
      }),
    });
  } else if (projectId) {
    // Fallback: project ID only (works for ID token verification
    // when running in a Google Cloud environment or with Application Default Credentials)
    adminApp = initializeApp({ projectId });
  } else {
    throw new Error(
      "Firebase Admin SDK requires at least NEXT_PUBLIC_FIREBASE_PROJECT_ID to be set"
    );
  }

  adminAuth = getAuth(adminApp);
  return { app: adminApp, auth: adminAuth };
}

/**
 * Verify a Firebase ID token and return the decoded token payload.
 * Returns the decoded token containing uid, email, and other claims.
 * Throws an error if the token is invalid or expired.
 */
export async function verifyIdToken(token: string): Promise<DecodedIdToken> {
  const { auth } = getFirebaseAdmin();
  return auth.verifyIdToken(token);
}

export { getFirebaseAdmin };
