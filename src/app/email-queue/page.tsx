"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import QueueStats from "@/components/email-queue/queue-stats";
import QueueFilters from "@/components/email-queue/queue-filters";
import QueueActions from "@/components/email-queue/queue-actions";
import QueueTable from "@/components/email-queue/queue-table";
import SendProgressBar, { SendProgress } from "@/components/email-queue/send-progress";
import SidebarNav from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import {
  EmailQueueItem,
  EmailQueueFilters,
  EmailQueueStats,
} from "@/types/email-queue";
import { ArrowLeft, Mail, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { toast } from "sonner";

const GMAIL_DAILY_LIMIT = 100;

export default function EmailQueuePage() {
  const router = useRouter();
  const [items, setItems] = useState<EmailQueueItem[]>([]);
  const [stats, setStats] = useState<EmailQueueStats>({
    total: 0,
    pending: 0,
    sent: 0,
    failed: 0,
  });
  const [filters, setFilters] = useState<EmailQueueFilters>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [viewItem, setViewItem] = useState<EmailQueueItem | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [sendProgress, setSendProgress] = useState<SendProgress>({
    total: 0,
    sent: 0,
    failed: 0,
    current: "",
    isActive: false,
  });
  const prevSentCount = useRef(0);

  // Fetch queue items
  const fetchQueue = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);
      if (filters.dateFrom) params.append("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.append("dateTo", filters.dateTo);

      const response = await apiFetch(`/api/email-queue?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setItems(data.data);
        setStats(data.stats);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error("Failed to fetch queue:", error);
      toast.error("Failed to load email queue");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchQueue();

    // Auto-refresh every 5 seconds to show real-time status updates
    const interval = setInterval(() => {
      fetchQueue();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchQueue]);

  // Gmail daily limit warning
  const showLimitWarning = stats.sent >= GMAIL_DAILY_LIMIT * 0.8;

  // Send selected emails
  const handleSendSelected = async () => {
    if (selectedIds.length === 0) return;

    const confirmed = confirm(
      `Send ${selectedIds.length} email(s)? This requires internet connection.`
    );
    if (!confirmed) return;

    // Initialize progress bar
    const sendingItems = items.filter((i) => selectedIds.includes(i.id));
    prevSentCount.current = stats.sent;
    setSendProgress({
      total: selectedIds.length,
      sent: 0,
      failed: 0,
      current: sendingItems[0]?.recipientName || "",
      isActive: true,
    });

    setIsSending(true);
    toast.info(`Batch send started: ${selectedIds.length} email(s)`);

    try {
      const response = await apiFetch("/api/batch-send", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds }),
      });

      const data = await response.json();

      if (data.success) {
        const { results } = data;
        setSendProgress({
          total: selectedIds.length,
          sent: results?.success || selectedIds.length,
          failed: results?.failed || 0,
          current: "",
          isActive: false,
        });

        if (results?.failed > 0) {
          toast.warning(
            `Batch complete: ${results.success} sent, ${results.failed} failed`
          );
        } else {
          toast.success(data.message || `All ${selectedIds.length} emails sent!`);
        }

        setSelectedIds([]);
        fetchQueue();
      } else {
        setSendProgress((prev) => ({ ...prev, isActive: false }));
        toast.error("Failed to send emails: " + data.error);
      }
    } catch (error) {
      console.error("Send error:", error);
      setSendProgress((prev) => ({ ...prev, isActive: false }));
      toast.error("Network error. Please check your internet connection.");
    } finally {
      setIsSending(false);
    }
  };

  // Send single email directly
  const handleSendOne = async (id: number) => {
    const confirmed = confirm("Send this email now?");
    if (!confirmed) return;

    setIsSending(true);
    try {
      // Find the item from the current items list
      const item = items.find((i) => i.id === id);
      if (!item) {
        toast.error("Email not found in queue");
        return;
      }

      // Update status to "sending" immediately
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "sending" } : i))
      );

      toast.info(`Sending to ${item.recipientName}...`);

      // Call the send-certificate API
      const response = await apiFetch("/api/send-certificate", {
        method: "POST",
        body: JSON.stringify({
          email: item.recipientEmail,
          subject: item.subject,
          message: item.message,
          certificateImage: item.certificateImage,
          recipientName: item.recipientName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Update status to "sent" in database
        await apiFetch("/api/update-status", {
          method: "POST",
          body: JSON.stringify({
            id: item.id,
            status: "sent",
            sentAt: new Date().toISOString(),
          }),
        });

        toast.success(`Email sent to ${item.recipientName}!`);
        fetchQueue();
      } else {
        // Mark as failed
        await apiFetch("/api/update-status", {
          method: "POST",
          body: JSON.stringify({
            id: item.id,
            status: "failed",
            errorMessage: data.error || "Failed to send email",
          }),
        });

        toast.error("Failed to send: " + (data.error || "Unknown error"));
        fetchQueue();
      }
    } catch (error) {
      console.error("Send error:", error);

      // Mark as failed on network error
      try {
        await apiFetch("/api/update-status", {
          method: "POST",
          body: JSON.stringify({
            id: id,
            status: "failed",
            errorMessage:
              error instanceof Error ? error.message : "Network error",
          }),
        });
      } catch (e) {
        console.error("Failed to update status:", e);
      }

      toast.error("Network error. Please check your internet connection.");
      fetchQueue();
    } finally {
      setIsSending(false);
    }
  };

  // Retry a failed email (reset to pending, then send)
  const handleRetry = async (id: number) => {
    try {
      // Reset to pending first
      await apiFetch("/api/email-queue", {
        method: "PATCH",
        body: JSON.stringify({ id, status: "pending", errorMessage: null }),
      });

      toast.info("Retrying email...");
      fetchQueue();

      // Then send it
      handleSendOne(id);
    } catch (error) {
      console.error("Retry error:", error);
      toast.error("Failed to retry email");
    }
  };

  // Delete selected emails
  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;

    const confirmed = confirm(
      `Delete ${selectedIds.length} email(s)? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await Promise.all(
        selectedIds.map((id) =>
          apiFetch(`/api/email-queue?id=${id}`, { method: "DELETE" })
        )
      );

      setSelectedIds([]);
      fetchQueue();
      toast.success(`Deleted ${selectedIds.length} email(s)`);
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete emails");
    }
  };

  // Delete single email
  const handleDeleteOne = async (id: number) => {
    const confirmed = confirm("Delete this email? This cannot be undone.");
    if (!confirmed) return;

    try {
      await apiFetch(`/api/email-queue?id=${id}`, { method: "DELETE" });
      fetchQueue();
      toast.success("Email deleted");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete email");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen bg-gray-50 dark:bg-zinc-950 p-6"
    >
      {/* Floating Sidebar Navigation */}
      <SidebarNav />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex items-center justify-between mb-6"
        >
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.push("/generator")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Generator
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <Mail className="w-8 h-8 text-blue-600" />
                Email Queue
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2">
                Manage and send certificate emails
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: "spring" }}
                  className="inline-flex items-center gap-1 text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded-full"
                >
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Live (updates every 5s)
                </motion.span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Last refresh: {lastRefresh.toLocaleTimeString()}
                </span>
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <QueueStats stats={stats} />
        </motion.div>

        {/* Gmail Daily Limit Warning */}
        {showLimitWarning && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-center gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="text-sm">
              <span className="font-medium text-amber-800 dark:text-amber-300">
                Gmail daily limit warning:
              </span>{" "}
              <span className="text-amber-700 dark:text-amber-400">
                You have sent {stats.sent} emails today. Gmail free accounts allow ~{GMAIL_DAILY_LIMIT} emails/day.
                Sending more may result in temporary blocks.
              </span>
            </div>
          </motion.div>
        )}

        {/* Send Progress Bar */}
        <SendProgressBar progress={sendProgress} />

        {/* Filters */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <QueueFilters
            filters={filters}
            onFiltersChange={setFilters}
            onReset={() => setFilters({})}
          />
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <QueueActions
            selectedCount={selectedIds.length}
            onSendSelected={handleSendSelected}
            onDeleteSelected={handleDeleteSelected}
            onRefresh={fetchQueue}
            isSending={isSending}
          />
        </motion.div>

        {/* Table */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-12"
            >
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">
                Loading email queue...
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="table"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, delay: 0.5 }}
            >
              <QueueTable
                items={items}
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                onDelete={handleDeleteOne}
                onSend={handleSendOne}
                onRetry={handleRetry}
                onView={setViewItem}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* View Item Dialog */}
        <AnimatePresence>
          {viewItem && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onClick={() => setViewItem(null)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                transition={{ duration: 0.3, type: "spring" }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-zinc-900 rounded-lg shadow-xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col"
              >
                <div className="p-6 border-b border-gray-200 dark:border-zinc-700 shrink-0">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                      <Mail className="w-5 h-5 text-blue-600" />
                      Email Details
                    </h2>
                    <button
                      onClick={() => setViewItem(null)}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-6 overflow-y-auto flex-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-sm font-semibold text-gray-600 dark:text-gray-400 block mb-2">
                        Recipient Name
                      </label>
                      <p className="text-lg font-medium">
                        {viewItem.recipientName}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-600 dark:text-gray-400 block mb-2">
                        Email Address
                      </label>
                      <p className="text-lg font-medium">
                        {viewItem.recipientEmail}
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600 dark:text-gray-400 block mb-2">
                      Subject
                    </label>
                    <p className="text-lg">{viewItem.subject}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600 dark:text-gray-400 block mb-2">
                      Message
                    </label>
                    <div className="bg-gray-50 dark:bg-zinc-800 p-4 rounded-lg border border-gray-200 dark:border-zinc-700">
                      <p className="text-sm whitespace-pre-wrap">
                        {viewItem.message}
                      </p>
                    </div>
                  </div>
                  {viewItem.errorMessage && (
                    <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
                      <label className="text-sm font-semibold text-red-600 dark:text-red-400 block mb-2">
                        Error Message
                      </label>
                      <p className="text-sm text-red-600 dark:text-red-400">
                        {viewItem.errorMessage}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-semibold text-gray-600 dark:text-gray-400 block mb-2">
                      Certificate Preview
                    </label>
                    <div className="border-2 border-gray-200 dark:border-zinc-700 rounded-lg overflow-hidden bg-gray-100 dark:bg-zinc-800">
                      <img
                        src={viewItem.certificateImage}
                        alt="Certificate"
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
                <div className="p-6 border-t border-gray-200 dark:border-zinc-700 flex justify-end gap-2 shrink-0 bg-white dark:bg-zinc-900">
                  {viewItem.status === "pending" && (
                    <Button
                      onClick={() => {
                        setViewItem(null);
                        handleSendOne(viewItem.id);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Send Now
                    </Button>
                  )}
                  {viewItem.status === "failed" && (
                    <Button
                      onClick={() => {
                        setViewItem(null);
                        handleRetry(viewItem.id);
                      }}
                      className="bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Retry
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => setViewItem(null)}>
                    Close
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
