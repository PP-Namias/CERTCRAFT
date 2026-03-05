// src/app/dashboard/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import ProtectedRoute from "@/components/auth/protected-route";
import { useAuth } from "@/hooks/use-auth";
import OnboardingTour from "@/components/onboarding/tour";
import OnboardingWizard from "@/components/onboarding/onboarding-wizard";
import { Mail, Layout, Video, Activity, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
  },
};

function DashboardContent() {
  const router = useRouter();
  const { user } = useAuth();
  const [showTour, setShowTour] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [healthData, setHealthData] = useState<{
    status: string;
    checks: Array<{ name: string; status: string; responseTimeMs: number; details?: string }>;
  } | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const response = await apiFetch("/api/health");
      const data = await response.json();
      setHealthData(data);
    } catch {
      // silently fail -- health check is informational
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  // Check if onboarding wizard should be shown (first-time users without SMTP)
  useEffect(() => {
    const onboardingStatus = localStorage.getItem("certcraft_onboarding_complete");
    if (onboardingStatus) return; // Already completed or skipped

    // Check if user has SMTP configured
    const checkSmtp = async () => {
      try {
        const response = await apiFetch("/api/smtp-settings");
        const data = await response.json();
        if (!data.success || !data.configured) {
          // No SMTP configured -- show onboarding
          setShowOnboarding(true);
        } else {
          // SMTP already configured, mark onboarding as done
          localStorage.setItem("certcraft_onboarding_complete", "completed");
        }
      } catch {
        // If we can't check, don't block the user
      }
    };
    checkSmtp();
  }, []);

  useEffect(() => {
    // Check if user has seen the tour before
    const hasSeenTour = localStorage.getItem("hasSeenTour");
    if (!hasSeenTour) {
      // Show tour after a brief delay
      const timer = setTimeout(() => setShowTour(true), 500);
      return () => clearTimeout(timer);
    }

    // Listen for showTour event from sidebar
    const handleShowTour = () => setShowTour(true);
    globalThis.addEventListener('showTour', handleShowTour);
    return () => globalThis.removeEventListener('showTour', handleShowTour);
  }, []);

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem("hasSeenTour", "true");
  };

  return (
    <div className="relative z-10 min-h-screen">
      {/* Onboarding Wizard (first-time setup) */}
      {showOnboarding && (
        <OnboardingWizard onComplete={() => setShowOnboarding(false)} />
      )}

      {/* Onboarding Tour */}
      {showTour && <OnboardingTour onComplete={handleTourComplete} />}

      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl shadow-lg border-b border-gray-200/50 dark:border-zinc-700/50 sticky top-0 z-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6 flex justify-between items-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-(--neutral-800) dark:text-(--neutral-100)" style={{ fontFamily: "Merriweather, serif" }}>
            Dashboard
          </h1>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-sm text-(--neutral-600) dark:text-(--neutral-400) font-medium">
              Welcome, {user?.displayName || user?.email?.split('@')[0]}
            </span>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mb-8 lg:mb-10"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-2 lg:mb-3 bg-linear-to-r from-(--primary-600) via-(--primary-500) to-(--accent-500) bg-clip-text text-transparent" style={{ fontFamily: "Merriweather, serif" }}>
              Welcome Back!
            </h2>
            <p className="text-base sm:text-lg text-(--neutral-600) dark:text-(--neutral-400)">
              Create and manage your certificates with ease
            </p>
          </motion.div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                transition={{ delay: 0, duration: 0.4, type: "spring" }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl border border-(--neutral-200) dark:border-(--neutral-800) p-6 cursor-pointer relative overflow-hidden group"
                data-tour="create-new"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-50 rounded-bl-full"></div>
                <div className="w-12 h-12 bg-(--primary-100) dark:bg-(--primary-900) rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform relative z-10">
                  <svg
                    className="w-6 h-6 text-(--primary-600)"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-(--neutral-800) dark:text-(--neutral-100)">
                  Create New Certificate
                </h3>
                <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400) mb-4">
                  Start creating a new certificate from scratch
                </p>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={() => router.push("/generator")}
                    className="w-full shadow-lg"
                    style={{ backgroundColor: "var(--primary-500)", color: "white" }}
                  >
                    Create Now
                  </Button>
                </motion.div>
              </motion.div>

              <motion.div
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                transition={{ delay: 0.1, duration: 0.4, type: "spring" }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl border border-(--neutral-200) dark:border-(--neutral-800) p-6 cursor-pointer relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-orange-100 to-transparent dark:from-orange-900 opacity-50 rounded-bl-full"></div>
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform relative z-10">
                  <svg
                    className="w-6 h-6 text-orange-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-(--neutral-800) dark:text-(--neutral-100)">Email Queue</h3>
                <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400) mb-4">
                  Manage and send certificate emails
                </p>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={() => router.push("/email-queue")}
                    className="w-full bg-orange-600 hover:bg-orange-700 shadow-lg"
                  >
                    Open Queue
                  </Button>
                </motion.div>
              </motion.div>

              <motion.div
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                transition={{ delay: 0.2, duration: 0.4, type: "spring" }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl border border-(--neutral-200) dark:border-(--neutral-800) p-6 cursor-pointer relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-green-100 to-transparent dark:from-green-900 opacity-50 rounded-bl-full"></div>
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform relative z-10">
                  <svg
                    className="w-6 h-6 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-(--neutral-800) dark:text-(--neutral-100)">Templates</h3>
                <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400) mb-4">
                  Browse and manage certificate templates
                </p>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={() => router.push("/templates")}
                    className="w-full bg-green-600 hover:bg-green-700 shadow-lg"
                  >
                    View Templates
                  </Button>
                </motion.div>
              </motion.div>

              <motion.div
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                transition={{ delay: 0.3, duration: 0.4, type: "spring" }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl border border-(--neutral-200) dark:border-(--neutral-800) p-6 cursor-pointer relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-pink-100 to-transparent dark:from-pink-900 opacity-50 rounded-bl-full"></div>
                <div className="w-12 h-12 bg-pink-100 dark:bg-pink-900 rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform relative z-10">
                  <Video className="w-6 h-6 text-pink-600" />
                </div>
                <h3 className="text-lg font-semibold mb-2 text-(--neutral-800) dark:text-(--neutral-100)">Video Tutorials</h3>
                <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400) mb-4">
                  Learn with step-by-step video guides
                </p>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={() => router.push("/tutorials")}
                    className="w-full bg-pink-600 hover:bg-pink-700 shadow-lg"
                  >
                    Watch Now
                  </Button>
                </motion.div>
              </motion.div>
            </div>

          {/* System Health Card */}
          {healthData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.5 }}
              className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl border border-(--neutral-200) dark:border-(--neutral-800) p-6 mb-8"
            >
              <div className="flex items-center gap-3 mb-4">
                <Activity className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-(--neutral-800) dark:text-(--neutral-100)">
                  System Status
                </h3>
                <span className={`ml-auto text-xs px-2 py-1 rounded-full font-medium ${
                  healthData.status === "healthy"
                    ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                    : healthData.status === "degraded"
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300"
                      : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                }`}>
                  {healthData.status.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {healthData.checks.map((check) => (
                  <div
                    key={check.name}
                    className="flex items-center gap-2 bg-gray-50 dark:bg-zinc-900 rounded-lg p-3"
                  >
                    {check.status === "healthy" ? (
                      <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                    ) : check.status === "degraded" ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                        {check.name.replace(/_/g, " ")}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {check.details || check.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Info Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.6 }}
            className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-sm rounded-2xl shadow-xl border border-(--primary-200) dark:border-(--primary-800) p-8 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-30 rounded-bl-full"></div>
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-4 text-(--neutral-800) dark:text-(--neutral-100)" style={{ fontFamily: "Merriweather, serif" }}>Getting Started</h3>
              <ul className="space-y-3 text-sm text-(--neutral-700) dark:text-(--neutral-300)">
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">Click "Create New Certificate" to start designing</span>
                </li>
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">
                    Upload your certificate template or use a default one
                  </span>
                </li>
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">
                    Add text fields, signatures (images), and customize fonts
                  </span>
                </li>
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">Drag and position elements on the certificate</span>
                </li>
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">
                    Add certificates to Email Queue to send later (works offline!)
                  </span>
                </li>
                <li className="flex items-start group">
                  <span className="mr-3 text-(--primary-500) font-bold">•</span>
                  <span className="group-hover:text-(--primary-600) dark:group-hover:text-(--primary-400) transition-colors">Download your finished certificate as PNG</span>
                </li>
              </ul>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
