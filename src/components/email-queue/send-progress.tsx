"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

export interface SendProgress {
  total: number;
  sent: number;
  failed: number;
  current: string; // current recipient name/email
  isActive: boolean;
}

interface SendProgressProps {
  progress: SendProgress;
}

export default function SendProgressBar({ progress }: SendProgressProps) {
  const { total, sent, failed, current, isActive } = progress;
  const completed = sent + failed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (!isActive && completed === 0) return null;

  return (
    <AnimatePresence>
      {(isActive || completed > 0) && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mb-6 bg-white dark:bg-zinc-900 rounded-lg shadow border border-gray-200 dark:border-zinc-700 p-4"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {isActive ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              ) : failed > 0 ? (
                <XCircle className="w-4 h-4 text-amber-500" />
              ) : (
                <CheckCircle className="w-4 h-4 text-green-600" />
              )}
              <span className="text-sm font-medium">
                {isActive
                  ? `Sending emails... (${completed}/${total})`
                  : failed > 0
                    ? `Batch complete with ${failed} error(s)`
                    : "All emails sent successfully!"}
              </span>
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {percent}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-200 dark:bg-zinc-700 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className={`h-2.5 rounded-full ${
                failed > 0
                  ? "bg-gradient-to-r from-green-500 to-amber-500"
                  : "bg-blue-600"
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              {sent} sent
            </span>
            {failed > 0 && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-red-500 rounded-full" />
                {failed} failed
              </span>
            )}
            {isActive && current && (
              <span className="ml-auto truncate max-w-[200px]">
                Sending to: {current}
              </span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
