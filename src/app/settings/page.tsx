"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  User,
  CheckCircle,
  XCircle,
  Loader2,
  Trash2,
  ExternalLink,
  AlertCircle,
  Shield,
} from "lucide-react";
import SidebarNav from "@/components/layout/sidebar-nav";
import ProtectedRoute from "@/components/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api-client";

type VerificationStatus = "not-configured" | "testing" | "verified" | "failed";

interface SmtpSettingsData {
  id: number;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string; // masked
  fromName: string;
  isVerified: boolean;
}

function SettingsContent() {
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [fromName, setFromName] = useState("");
  const [status, setStatus] = useState<VerificationStatus>("not-configured");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [existingSettings, setExistingSettings] =
    useState<SmtpSettingsData | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await apiFetch("/api/smtp-settings");
      const data = await response.json();

      if (data.success && data.configured && data.data) {
        setExistingSettings(data.data);
        setSmtpUser(data.data.smtpUser);
        setFromName(data.data.fromName);
        setSmtpPass(""); // Never pre-fill password
        setStatus(data.data.isVerified ? "verified" : "failed");
      } else {
        setStatus("not-configured");
      }
    } catch {
      console.error("Failed to load SMTP settings");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!smtpUser || !smtpPass || !fromName) {
      setErrorMessage("All fields are required.");
      return;
    }

    setIsSaving(true);
    setStatus("testing");

    try {
      const response = await apiFetch("/api/smtp-settings", {
        method: "POST",
        body: JSON.stringify({
          smtpUser,
          smtpPass,
          fromName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setStatus(data.verified ? "verified" : "failed");
        setSuccessMessage(data.message);
        setExistingSettings(data.data);
        setSmtpPass(""); // Clear password field after save
      } else {
        setStatus("failed");
        setErrorMessage(data.error || "Failed to save settings");
      }
    } catch (error) {
      setStatus("failed");
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save settings"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete your SMTP settings? You will not be able to send emails until you reconfigure."
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await apiFetch("/api/smtp-settings", {
        method: "DELETE",
      });

      const data = await response.json();

      if (data.success) {
        setExistingSettings(null);
        setSmtpUser("");
        setSmtpPass("");
        setFromName("");
        setStatus("not-configured");
        setSuccessMessage("SMTP settings deleted.");
      } else {
        setErrorMessage(data.error || "Failed to delete settings");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete settings"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case "not-configured":
        return (
          <Badge
            variant="outline"
            className="border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-400"
          >
            <AlertCircle className="mr-1 h-3 w-3" />
            Not Configured
          </Badge>
        );
      case "testing":
        return (
          <Badge
            variant="outline"
            className="border-blue-300 text-blue-600 dark:border-blue-600 dark:text-blue-400"
          >
            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            Testing...
          </Badge>
        );
      case "verified":
        return (
          <Badge
            variant="outline"
            className="border-green-300 text-green-600 dark:border-green-600 dark:text-green-400"
          >
            <CheckCircle className="mr-1 h-3 w-3" />
            Verified
          </Badge>
        );
      case "failed":
        return (
          <Badge
            variant="outline"
            className="border-red-300 text-red-600 dark:border-red-600 dark:text-red-400"
          >
            <XCircle className="mr-1 h-3 w-3" />
            Failed
          </Badge>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Email Settings
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Configure your Gmail SMTP credentials to send certificates directly
          </p>
        </div>
        {getStatusBadge()}
      </div>

      {/* Instructions Card */}
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-blue-900 dark:text-blue-200">
              How to get a Gmail App Password
            </h3>
            <ol className="mt-2 space-y-1 text-sm text-blue-800 dark:text-blue-300 list-decimal list-inside">
              <li>
                Go to your{" "}
                <a
                  href="https://myaccount.google.com/security"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium inline-flex items-center gap-0.5"
                >
                  Google Account Security
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>Enable 2-Step Verification (required)</li>
              <li>
                Go to{" "}
                <a
                  href="https://myaccount.google.com/apppasswords"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium inline-flex items-center gap-0.5"
                >
                  App Passwords
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                Create a new app password (name it &quot;CertCraft&quot; or
                &quot;Mail&quot;)
              </li>
              <li>Copy the 16-character password and paste it below</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {errorMessage && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300">
          {successMessage}
        </div>
      )}

      {/* Form */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-zinc-900 space-y-5">
        {/* Gmail Address */}
        <div className="space-y-2">
          <label
            htmlFor="smtp-user"
            className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            <Mail className="h-4 w-4" />
            Gmail Address
          </label>
          <Input
            id="smtp-user"
            type="email"
            placeholder="yourname@gmail.com"
            value={smtpUser}
            onChange={(e) => setSmtpUser(e.target.value)}
            className="w-full"
          />
        </div>

        {/* App Password */}
        <div className="space-y-2">
          <label
            htmlFor="smtp-pass"
            className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            <Lock className="h-4 w-4" />
            App Password
          </label>
          <Input
            id="smtp-pass"
            type="password"
            placeholder={
              existingSettings
                ? `Current: ${existingSettings.smtpPass} (enter new to change)`
                : "xxxx xxxx xxxx xxxx"
            }
            value={smtpPass}
            onChange={(e) => setSmtpPass(e.target.value)}
            className="w-full font-mono"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            16-character password from Google App Passwords (spaces optional)
          </p>
        </div>

        {/* Display Name */}
        <div className="space-y-2">
          <label
            htmlFor="from-name"
            className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            <User className="h-4 w-4" />
            Display Name (From)
          </label>
          <Input
            id="from-name"
            type="text"
            placeholder="Your Name or Organization"
            value={fromName}
            onChange={(e) => setFromName(e.target.value)}
            className="w-full"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Recipients will see this name when they receive the certificate email
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            onClick={handleSave}
            disabled={isSaving || !smtpUser || !smtpPass || !fromName}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing & Saving...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Save & Test Connection
              </>
            )}
          </Button>

          {existingSettings && (
            <Button
              onClick={handleDelete}
              disabled={isDeleting}
              variant="outline"
              className="text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-950/30"
            >
              {isDeleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete Settings
            </Button>
          )}
        </div>
      </div>

      {/* Info Note */}
      <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <p>
          Your App Password is encrypted at rest and never displayed in full.
          Gmail free accounts can send approximately 100 emails per day.
        </p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="min-h-screen bg-gray-50 dark:bg-zinc-950 p-6"
      >
        <SidebarNav />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <SettingsContent />
        </div>
      </motion.div>
    </ProtectedRoute>
  );
}
