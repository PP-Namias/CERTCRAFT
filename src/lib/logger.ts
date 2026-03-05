/**
 * Server-side error logger with timestamp and request context.
 * Used by API routes for consistent error logging.
 */

interface LogContext {
  route: string;
  method: string;
  userId?: string;
  [key: string]: unknown;
}

function formatTimestamp(): string {
  return new Date().toISOString();
}

export function logError(message: string, error: unknown, context?: LogContext): void {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  console.error(
    JSON.stringify({
      level: "error",
      timestamp: formatTimestamp(),
      message,
      error: errorMessage,
      stack: errorStack,
      ...context,
    })
  );
}

export function logWarn(message: string, context?: LogContext): void {
  console.warn(
    JSON.stringify({
      level: "warn",
      timestamp: formatTimestamp(),
      message,
      ...context,
    })
  );
}

export function logInfo(message: string, context?: LogContext): void {
  console.info(
    JSON.stringify({
      level: "info",
      timestamp: formatTimestamp(),
      message,
      ...context,
    })
  );
}
