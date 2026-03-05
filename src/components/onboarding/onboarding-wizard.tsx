"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-client";
import {
  X,
  ArrowRight,
  ArrowLeft,
  Mail,
  Lock,
  User,
  CheckCircle,
  Loader2,
  ExternalLink,
  Sparkles,
  Settings,
  Palette,
} from "lucide-react";

const ONBOARDING_KEY = "certcraft_onboarding_complete";

interface OnboardingWizardProps {
  onComplete: () => void;
}

export default function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = useState(0);

  // SMTP form state (Step 2)
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [fromName, setFromName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [smtpError, setSmtpError] = useState("");
  const [smtpSuccess, setSmtpSuccess] = useState(false);

  useEffect(() => {
    // Pre-fill display name if available
    if (user?.displayName) {
      setFromName(user.displayName);
    }
    if (user?.email) {
      setSmtpUser(user.email);
    }
  }, [user]);

  const handleSkip = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, "skipped");
    onComplete();
  }, [onComplete]);

  const handleFinish = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, "completed");
    onComplete();
  }, [onComplete]);

  const handleSaveSmtp = async () => {
    setSmtpError("");
    setSmtpSuccess(false);

    if (!smtpUser || !smtpPass || !fromName) {
      setSmtpError("All fields are required.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiFetch("/api/smtp-settings", {
        method: "POST",
        body: JSON.stringify({
          smtpHost: "smtp.gmail.com",
          smtpPort: 587,
          smtpUser,
          smtpPass,
          fromName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSmtpSuccess(true);
      } else {
        setSmtpError(data.error || "Failed to save SMTP settings. Check your credentials.");
      }
    } catch {
      setSmtpError("Network error. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const steps = [
    // Step 0: Welcome
    {
      title: "Welcome to CERTCRAFT",
      content: (
        <div className="text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-linear-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
              {user?.displayName ? `Hi, ${user.displayName}!` : "Hi there!"}
            </h3>
            <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
              CERTCRAFT lets you design professional certificates, batch generate them for
              multiple recipients, and send them directly via email. Let&apos;s get you set
              up in just a couple of steps.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                <Palette className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">
                Design
              </span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <Settings className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">
                Configure
              </span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
                <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">
                Send
              </span>
            </div>
          </div>
        </div>
      ),
    },
    // Step 1: Gmail SMTP
    {
      title: "Configure Gmail SMTP",
      content: (
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Connect your Gmail account to send certificates directly. You will need a
            Gmail App Password (not your regular password).
          </p>

          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              <strong>How to get an App Password:</strong> Go to{" "}
              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noopener noreferrer"
                className="underline inline-flex items-center gap-1"
              >
                Google App Passwords
                <ExternalLink className="w-3 h-3" />
              </a>
              {" "}(requires 2FA enabled). Create a new app password and paste it below.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-2 mb-1">
                <User className="w-4 h-4" />
                Gmail Address
              </label>
              <Input
                type="email"
                placeholder="you@gmail.com"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-2 mb-1">
                <Lock className="w-4 h-4" />
                App Password
              </label>
              <Input
                type="password"
                placeholder="xxxx xxxx xxxx xxxx"
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4" />
                From Name
              </label>
              <Input
                type="text"
                placeholder="Your Name or Organization"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
              />
            </div>
          </div>

          {smtpError && (
            <p className="text-sm text-red-600 dark:text-red-400">{smtpError}</p>
          )}

          {smtpSuccess && (
            <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
              <CheckCircle className="w-4 h-4" />
              SMTP configured and verified successfully!
            </div>
          )}

          <Button
            onClick={handleSaveSmtp}
            disabled={isSaving || smtpSuccess}
            className="w-full"
            style={{
              backgroundColor: smtpSuccess ? "var(--green-600, #16a34a)" : "var(--primary-500)",
              color: "white",
            }}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing connection...
              </>
            ) : smtpSuccess ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Connected
              </>
            ) : (
              "Save & Test Connection"
            )}
          </Button>
        </div>
      ),
    },
    // Step 2: Quick Start Tutorial
    {
      title: "You are all set!",
      content: (
        <div className="text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-linear-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
              Ready to create certificates
            </h3>
            <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Here is a quick overview of what you can do next:
            </p>
          </div>
          <div className="text-left space-y-3">
            <div
              className="flex items-start gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              onClick={() => {
                handleFinish();
                router.push("/generator");
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  Create a Certificate
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Open the generator, pick a template, and start designing
                </p>
              </div>
            </div>
            <div
              className="flex items-start gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              onClick={() => {
                handleFinish();
                router.push("/templates");
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  Browse Templates
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Upload your own designs or browse the template library
                </p>
              </div>
            </div>
            <div
              className="flex items-start gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              onClick={() => {
                handleFinish();
                router.push("/tutorials");
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Settings className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  View Tutorials
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Step-by-step guides for batch generation and email delivery
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const currentStep = steps[step];
  const isLastStep = step === steps.length - 1;
  const isFirstStep = step === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4 bg-white dark:bg-neutral-950 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-neutral-100 dark:bg-neutral-800">
          <div
            className="h-full bg-blue-500 transition-all duration-300"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>

        {/* Close / Skip button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors z-10"
          title="Skip for now"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="p-6 pt-8">
          <div className="text-center mb-4">
            <p className="text-xs text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1">
              Step {step + 1} of {steps.length}
            </p>
            <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">
              {currentStep.title}
            </h2>
          </div>

          <div className="mb-6">{currentStep.content}</div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            {!isFirstStep ? (
              <Button
                variant="ghost"
                onClick={() => setStep((s) => s - 1)}
                className="text-neutral-600 dark:text-neutral-400"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
            ) : (
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="text-neutral-500 dark:text-neutral-400 text-sm"
              >
                Skip for now
              </Button>
            )}

            {isLastStep ? (
              <Button
                onClick={handleFinish}
                style={{
                  backgroundColor: "var(--primary-500)",
                  color: "white",
                }}
              >
                Go to Dashboard
              </Button>
            ) : (
              <Button
                onClick={() => setStep((s) => s + 1)}
                style={{
                  backgroundColor: "var(--primary-500)",
                  color: "white",
                }}
              >
                {step === 1 && !smtpSuccess ? "Skip this step" : "Next"}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
