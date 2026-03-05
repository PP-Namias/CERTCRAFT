"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to console with timestamp for debugging
    console.error(
      `[CERTCRAFT Error] ${new Date().toISOString()}:`,
      error.message,
      error.digest ? `(digest: ${error.digest})` : ""
    );
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>

        <h1
          className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 mb-2"
          style={{ fontFamily: "Merriweather, serif" }}
        >
          Something went wrong
        </h1>

        <p className="text-neutral-600 dark:text-neutral-400 mb-2">
          An unexpected error occurred while loading this page. This has been
          logged for investigation.
        </p>

        {error.digest && (
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-6 font-mono">
            Error ID: {error.digest}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={reset}
            style={{ backgroundColor: "var(--primary-500)", color: "white" }}
            className="hover:opacity-90"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          <Button
            variant="outline"
            onClick={() => (window.location.href = "/dashboard")}
          >
            <Home className="w-4 h-4 mr-2" />
            Go to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
