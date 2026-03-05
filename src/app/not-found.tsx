import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
          <FileQuestion className="w-8 h-8 text-amber-500" />
        </div>

        <h1
          className="text-6xl font-bold text-neutral-300 dark:text-neutral-700 mb-4"
          style={{ fontFamily: "Merriweather, serif" }}
        >
          404
        </h1>

        <h2
          className="text-xl font-bold text-neutral-800 dark:text-neutral-100 mb-2"
          style={{ fontFamily: "Merriweather, serif" }}
        >
          Page not found
        </h2>

        <p className="text-neutral-600 dark:text-neutral-400 mb-8">
          The page you are looking for does not exist or has been moved.
          Check the URL or navigate back to the dashboard.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/dashboard">
            <Button
              style={{ backgroundColor: "var(--primary-500)", color: "white" }}
              className="hover:opacity-90"
            >
              <Home className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
