"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fafafa",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "1rem",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: "28rem" }}>
          <div
            style={{
              width: "4rem",
              height: "4rem",
              margin: "0 auto 1.5rem",
              borderRadius: "1rem",
              backgroundColor: "#fef2f2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AlertTriangle
              style={{ width: "2rem", height: "2rem", color: "#ef4444" }}
            />
          </div>

          <h1
            style={{
              fontSize: "1.5rem",
              fontWeight: "bold",
              color: "#1f2937",
              marginBottom: "0.5rem",
              fontFamily: "Merriweather, serif",
            }}
          >
            Critical Error
          </h1>

          <p
            style={{
              color: "#6b7280",
              marginBottom: "0.5rem",
              lineHeight: 1.6,
            }}
          >
            A critical error prevented the application from loading. This has
            been logged for investigation.
          </p>

          {error.digest && (
            <p
              style={{
                fontSize: "0.75rem",
                color: "#9ca3af",
                marginBottom: "1.5rem",
                fontFamily: "monospace",
              }}
            >
              Error ID: {error.digest}
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Button
              onClick={reset}
              style={{ backgroundColor: "#3b82f6", color: "white" }}
            >
              <RefreshCw
                style={{ width: "1rem", height: "1rem", marginRight: "0.5rem" }}
              />
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => (window.location.href = "/")}
            >
              Go to Home
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
