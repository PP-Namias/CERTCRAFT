// src/components/auth/session-provider.tsx
// Syncs Firebase auth state to the __session cookie for middleware protection
"use client";

import { useEffect } from "react";
import { initSessionSync } from "@/lib/auth-session";

/**
 * SessionProvider initializes the Firebase auth-to-cookie sync.
 * Include this component once in the app layout so that middleware
 * can read the session cookie for page route protection.
 *
 * This component renders nothing -- it only runs a side effect.
 */
export default function SessionProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  useEffect(() => {
    const unsubscribe = initSessionSync();
    return () => unsubscribe();
  }, []);

  return <>{children}</>;
}
