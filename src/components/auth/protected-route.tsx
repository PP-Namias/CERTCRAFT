// src/components/auth/protected-route.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

interface ProtectedRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
  loadingComponent?: React.ReactNode;
}

export default function ProtectedRoute({ children, redirectTo = "/login", loadingComponent }: ProtectedRouteProps) {
  // Support both shapes returned by different auth hooks: { isAuthenticated, isLoading } or { user, loading }
  const auth = useAuth() as any;
  const isAuthenticated = typeof auth.isAuthenticated !== 'undefined' ? auth.isAuthenticated : !!auth.user;
  const isLoading = typeof auth.isLoading !== 'undefined' ? auth.isLoading : !!auth.loading;

  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(redirectTo);
    }
  }, [isAuthenticated, isLoading, router, redirectTo]);

  if (isLoading) {
    if (loadingComponent) return <>{loadingComponent}</>;
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
} 
