"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

type AuthMode = "login" | "register" | "reset";

export default function LoginPage() {
  const { isAuthenticated, isLoading, login, register, signInWithGoogle, resetPassword } = useAuth();
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (authMode === "login") {
      if (!validateEmail(email)) {
        setError("Please enter a valid email address");
        return;
      }
      if (!password) {
        setError("Please enter your password");
        return;
      }

      setIsSubmitting(true);
      const result = await login(email, password);
      setIsSubmitting(false);

      if (result) {
        router.push("/dashboard");
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } else if (authMode === "register") {
      if (!displayName.trim()) {
        setError("Please enter your full name");
        return;
      }
      if (!validateEmail(email)) {
        setError("Please enter a valid email address");
        return;
      }
      if (!validatePassword(password)) {
        setError("Password must be at least 6 characters long");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      setIsSubmitting(true);
      const result = await register(email, password, displayName);
      setIsSubmitting(false);

      if (result) {
        setSuccess("Account created successfully! Please check your email to verify your account.");
        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      } else {
        setError("Failed to create account. Email may already be in use.");
      }
    } else if (authMode === "reset") {
      if (!validateEmail(email)) {
        setError("Please enter a valid email address");
        return;
      }

      setIsSubmitting(true);
      const result = await resetPassword(email);
      setIsSubmitting(false);

      if (result) {
        setSuccess("Password reset email sent! Please check your inbox.");
        setTimeout(() => {
          setAuthMode("login");
          setSuccess("");
        }, 3000);
      } else {
        setError("Failed to send reset email. Please try again.");
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setIsSubmitting(true);
    const result = await signInWithGoogle();
    setIsSubmitting(false);

    if (result) {
      router.push("/dashboard");
    } else {
      setError("Failed to sign in with Google. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-(--primary-50) via-(--neutral-50) to-(--accent-50) dark:from-(--primary-950) dark:via-(--neutral-950) dark:to-(--neutral-900)">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-(--primary-600) mx-auto mb-4" />
          <p className="text-(--neutral-600) dark:text-(--neutral-400)">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-(--primary-50) via-(--neutral-50) to-(--accent-50) dark:from-(--primary-950) dark:via-(--neutral-950) dark:to-(--neutral-900) relative overflow-hidden">
      {/* Subtle Grid Pattern Background */}
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02] pointer-events-none">
        <div
          className="absolute top-0 left-0 w-full h-full"
          style={{
            backgroundImage: `linear-gradient(var(--neutral-300) 1px, transparent 1px), linear-gradient(90deg, var(--neutral-300) 1px, transparent 1px)`,
            backgroundSize: "20px 20px",
          }}
        ></div>
      </div>

      {/* Floating Shapes */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-(--primary-200) dark:bg-(--primary-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_8s_ease-in-out_infinite]"></div>
      <div className="absolute top-40 right-10 w-96 h-96 bg-(--accent-200) dark:bg-(--accent-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_10s_ease-in-out_infinite_2s]"></div>

      <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          {/* Auth Card */}
          <div className="bg-white/80 dark:bg-(--neutral-900)/80 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-(--neutral-200) dark:border-(--neutral-800)">
            {/* Logo and Header */}
            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.6, type: "spring" }}
                className="w-20 h-20 mx-auto rounded-2xl flex items-center justify-center bg-linear-to-br from-(--primary-500) to-(--primary-600) shadow-lg mb-4"
              >
                <Image
                  src="/logo.png"
                  alt="CERTCRAFT Logo"
                  width={48}
                  height={48}
                  className="object-contain"
                />
              </motion.div>
              <h1
                className="font-bold text-2xl text-(--neutral-800) dark:text-(--neutral-100) mb-2"
                style={{ fontFamily: "Merriweather, serif" }}
              >
                CERTCRAFT
              </h1>
              <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400)">
                {authMode === "login" && "Sign in to your account"}
                {authMode === "register" && "Create your account"}
                {authMode === "reset" && "Reset your password"}
              </p>
            </div>

            {/* Error/Success Message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4"
                >
                  <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                </motion.div>
              )}
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4"
                >
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{success}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Display Name (Register only) */}
              <AnimatePresence mode="wait">
                {authMode === "register" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium text-(--neutral-700) dark:text-(--neutral-300) mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-(--neutral-400)" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-(--neutral-300) dark:border-(--neutral-700) rounded-lg focus:ring-2 focus:ring-(--primary-500) focus:border-transparent bg-white dark:bg-(--neutral-800) text-(--neutral-900) dark:text-(--neutral-100) transition-all"
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email Field */}
              <div>
                <label className="block text-sm font-medium text-(--neutral-700) dark:text-(--neutral-300) mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-(--neutral-400)" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-(--neutral-300) dark:border-(--neutral-700) rounded-lg focus:ring-2 focus:ring-(--primary-500) focus:border-transparent bg-white dark:bg-(--neutral-800) text-(--neutral-900) dark:text-(--neutral-100) transition-all"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              {/* Password Field (Login & Register) */}
              {authMode !== "reset" && (
                <div>
                  <label className="block text-sm font-medium text-(--neutral-700) dark:text-(--neutral-300) mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-(--neutral-400)" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-(--neutral-300) dark:border-(--neutral-700) rounded-lg focus:ring-2 focus:ring-(--primary-500) focus:border-transparent bg-white dark:bg-(--neutral-800) text-(--neutral-900) dark:text-(--neutral-100) transition-all"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-(--neutral-400) hover:text-(--neutral-600) dark:hover:text-(--neutral-300)"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {authMode === "register" && (
                    <p className="text-xs text-(--neutral-500) mt-1">
                      Must be at least 6 characters long
                    </p>
                  )}
                </div>
              )}

              {/* Confirm Password (Register only) */}
              <AnimatePresence mode="wait">
                {authMode === "register" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium text-(--neutral-700) dark:text-(--neutral-300) mb-2">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-(--neutral-400)" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-10 pr-12 py-3 border border-(--neutral-300) dark:border-(--neutral-700) rounded-lg focus:ring-2 focus:ring-(--primary-500) focus:border-transparent bg-white dark:bg-(--neutral-800) text-(--neutral-900) dark:text-(--neutral-100) transition-all"
                        placeholder="Confirm your password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-(--neutral-400) hover:text-(--neutral-600) dark:hover:text-(--neutral-300)"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Forgot Password Link (Login only) */}
              {authMode === "login" && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setAuthMode("reset")}
                    className="text-sm text-(--primary-600) dark:text-(--primary-400) hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full font-semibold py-3 px-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
                style={{
                  backgroundColor: "var(--primary-500)",
                  color: "white",
                }}
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Please wait...</span>
                  </div>
                ) : (
                  <>
                    {authMode === "login" && "Sign In"}
                    {authMode === "register" && "Create Account"}
                    {authMode === "reset" && "Send Reset Link"}
                  </>
                )}
              </Button>
            </form>

            {/* Google Sign In (Login & Register) */}
            {authMode !== "reset" && (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-(--neutral-300) dark:border-(--neutral-700)"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-(--neutral-900) text-(--neutral-500)">
                      Or continue with
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full font-medium py-3 px-4 rounded-lg border-2 border-(--neutral-300) dark:border-(--neutral-700) hover:bg-(--neutral-50) dark:hover:bg-(--neutral-800) transition-all"
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Sign in with Google
                </Button>
              </>
            )}

            {/* Mode Switch */}
            <div className="mt-6 text-center text-sm">
              {authMode === "login" && (
                <p className="text-(--neutral-600) dark:text-(--neutral-400)">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setError("");
                      setSuccess("");
                    }}
                    className="text-(--primary-600) dark:text-(--primary-400) hover:underline font-medium"
                  >
                    Sign up
                  </button>
                </p>
              )}
              {authMode === "register" && (
                <p className="text-(--neutral-600) dark:text-(--neutral-400)">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setError("");
                      setSuccess("");
                    }}
                    className="text-(--primary-600) dark:text-(--primary-400) hover:underline font-medium"
                  >
                    Sign in
                  </button>
                </p>
              )}
              {authMode === "reset" && (
                <p className="text-(--neutral-600) dark:text-(--neutral-400)">
                  Remember your password?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setError("");
                      setSuccess("");
                    }}
                    className="text-(--primary-600) dark:text-(--primary-400) hover:underline font-medium"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Security Notice */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-6 text-center"
          >
            <p className="text-xs text-(--neutral-500) dark:text-(--neutral-400)">
              Protected by Firebase Authentication. Your data is secure and encrypted.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
