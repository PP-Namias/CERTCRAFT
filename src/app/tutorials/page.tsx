// src/app/tutorials/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import ProtectedRoute from "@/components/auth/protected-route";
import { ArrowLeft, Play, FileText, Mail, Download } from "lucide-react";

const tutorials = [
  {
    id: 1,
    title: "Basic Certificate Creation",
    description:
      "Learn how to choose a template, add text, edit properties, and download your certificate",
    thumbnail: "/logo.png",
    videoId: "c-a30rrxuJY",
    duration: "1:27",
    level: "Beginner",
    icon: FileText,
    color: "blue",
    steps: [
      "Choose or upload a certificate template",
      "Add text fields to your certificate",
      "Edit text properties (font, size, color, position)",
      "Download your certificate as PNG",
    ],
  },
  {
    id: 2,
    title: "Batch Certificate Generation",
    description:
      "Generate multiple certificates at once using CSV with dynamic {{name}} placeholders",
    thumbnail: "/logo.png",
    videoId: "SA5cKbtJphU",
    duration: "3:00",
    level: "Intermediate",
    icon: Download,
    color: "purple",
    steps: [
      "Add {{name}} placeholder in your certificate text",
      "Download JSON or CSV sample file",
      "Edit the sample with recipient data",
      "Upload the updated CSV file",
      "Download all certificates as ZIP",
    ],
  },
  {
    id: 3,
    title: "Email Automation with n8n",
    description:
      "Set up automated email delivery with presets and Gmail integration (10 emails/day limit)",
    thumbnail: "/logo.png",
    videoId: "7Km3GB_Tsuc",
    duration: "1:56",
    level: "Advanced",
    icon: Mail,
    color: "orange",
    steps: [
      "Complete basic certificate setup",
      "Click 'Send Email' button",
      "Enter recipient's Gmail address",
      "Choose or customize email preset",
      "Send email (limit: 10 per day)",
    ],
  },
];

const colorClasses = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-900/20",
    border: "border-blue-200 dark:border-blue-800",
    icon: "bg-blue-100 dark:bg-blue-900 text-blue-600",
    badge: "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  purple: {
    bg: "bg-purple-50 dark:bg-purple-900/20",
    border: "border-purple-200 dark:border-purple-800",
    icon: "bg-purple-100 dark:bg-purple-900 text-purple-600",
    badge:
      "bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300",
    button: "bg-purple-600 hover:bg-purple-700",
  },
  orange: {
    bg: "bg-orange-50 dark:bg-orange-900/20",
    border: "border-orange-200 dark:border-orange-800",
    icon: "bg-orange-100 dark:bg-orange-900 text-orange-600",
    badge:
      "bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300",
    button: "bg-orange-600 hover:bg-orange-700",
  },
};

function TutorialsContent() {
  const router = useRouter();

  // Tutorials intentionally blanked per request. Video embeds and YouTube links removed.
  // This page will display placeholder cards for future video content.

  const placeholderCards = [1, 2, 3];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white dark:bg-zinc-800 shadow-sm border-b border-gray-200 dark:border-zinc-700 sticky top-0 z-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/dashboard")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold">Video Tutorials</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Video tutorials are temporarily blank. Content will be added later.
              </p>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content - Placeholder Cards */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {placeholderCards.map((id) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: id * 0.05 }}
              className="bg-white dark:bg-zinc-800 rounded-xl shadow-lg border-2 border-gray-200 dark:border-zinc-700 overflow-hidden"
            >
              <div className="relative h-48 bg-gray-100 dark:bg-zinc-900 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-zinc-800" />
              </div>

              <div className="p-6">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0" />
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-2">Coming Soon</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">This tutorial slot is intentionally blank.</p>
                  </div>
                </div>

                <div className="mt-4 mb-4">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">What you'll learn:</p>
                  <ul className="space-y-1.5">
                    <li className="flex items-start text-sm text-gray-700 dark:text-gray-300"><span className="mr-2 text-gray-400">•</span><span>Placeholder</span></li>
                    <li className="flex items-start text-sm text-gray-700 dark:text-gray-300"><span className="mr-2 text-gray-400">•</span><span>Placeholder</span></li>
                    <li className="flex items-start text-sm text-gray-700 dark:text-gray-300"><span className="mr-2 text-gray-400">•</span><span>Placeholder</span></li>
                  </ul>
                </div>

                <Button disabled className="w-full bg-gray-300 text-gray-700">Watch Tutorial</Button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Help Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="mt-12 rounded-xl p-8 border border-gray-200 dark:border-zinc-700"
        >
          <h3 className="text-xl font-bold mb-3">Need More Help?</h3>
          <p className="text-gray-700 dark:text-gray-300 mb-4">Check out our documentation for detailed guides, API references, and troubleshooting tips.</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => window.open("https://github.com/PP-Namias/CERTCRAFT", "_blank")} variant="outline">Documentation</Button>
            <Button onClick={() => window.open("https://github.com/PP-Namias/CERTCRAFT/issues", "_blank")} variant="outline">Report Issue</Button>
            <Button onClick={() => window.open("https://github.com/PP-Namias/CERTCRAFT/discussions", "_blank")} variant="outline">Community</Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export default function TutorialsPage() {
  return (
    <ProtectedRoute>
      <TutorialsContent />
    </ProtectedRoute>
  );
}
