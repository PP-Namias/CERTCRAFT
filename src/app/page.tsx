"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { 
  Award, 
  Upload, 
  Edit3, 
  Download, 
  Zap, 
  Shield, 
  Mail, 
  Users, 
  CheckCircle2,
  Sparkles,
  Globe,
  Lock,
  Send
} from "lucide-react";

export default function Home() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  // Show nothing while checking auth (prevents flash of landing page for logged-in users)
  if (isLoading || user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-(--neutral-50) dark:bg-(--neutral-950)">
        <div className="animate-pulse text-(--neutral-400)">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-(--primary-50) via-(--neutral-50) to-(--accent-50) dark:from-(--primary-950) dark:via-(--neutral-950) dark:to-(--neutral-900) relative overflow-hidden">
      {/* Subtle Grid Pattern Background */}
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02] pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full" style={{
          backgroundImage: `linear-gradient(var(--neutral-300) 1px, transparent 1px), linear-gradient(90deg, var(--neutral-300) 1px, transparent 1px)`,
          backgroundSize: '20px 20px'
        }}></div>
      </div>

      {/* Floating Shapes */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-(--primary-200) dark:bg-(--primary-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_8s_ease-in-out_infinite]"></div>
      <div className="absolute top-40 right-10 w-96 h-96 bg-(--accent-200) dark:bg-(--accent-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_10s_ease-in-out_infinite_2s]"></div>
      <div className="absolute -bottom-20 left-1/2 w-96 h-96 bg-(--primary-300) dark:bg-(--primary-800) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-20 animate-[pulse_12s_ease-in-out_infinite_4s]"></div>

      {/* Header */}
      <header className="container mx-auto px-4 py-6 relative z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-linear-to-br from-(--primary-500) to-(--primary-600) shadow-lg relative overflow-hidden">
              <Image
                src="/logo.png"
                alt="CERTCRAFT Logo"
                width={28}
                height={28}
                className="object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span
                className="text-xl font-bold text-(--primary-700) dark:text-(--primary-300)"
                style={{ fontFamily: "Merriweather, serif" }}
              >
                CERTCRAFT
              </span>
              <span className="text-xs text-(--neutral-600) dark:text-(--neutral-400)">
                Certificate Generator
              </span>
            </div>
          </div>
          <Button
            onClick={() => router.push("/login")}
            variant="outline"
            className="hover:opacity-90 transition-opacity mr-2"
            style={{
              borderColor: "var(--primary-500)",
              color: "var(--primary-600)",
            }}
          >
            Sign In
          </Button>
          <Button
            onClick={() => router.push("/login")}
            style={{
              backgroundColor: "var(--primary-500)",
              color: "white",
            }}
            className="hover:opacity-90 transition-opacity shadow-lg"
          >
            Get Started Free
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20 relative z-10">
        <div className="text-center max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-(--primary-100) dark:bg-(--primary-900) text-(--primary-700) dark:text-(--primary-200) px-5 py-2.5 rounded-full text-sm font-semibold mb-8 border border-(--primary-200) dark:border-(--primary-800) shadow-lg">
            Professional Certificate Generator
          </div>

          <h1
            className="text-5xl md:text-7xl font-bold mb-6 leading-tight"
            style={{ fontFamily: "Merriweather, serif" }}
          >
            <span className="bg-linear-to-r from-(--primary-600) via-(--primary-500) to-(--accent-500) bg-clip-text text-transparent relative inline-block">
              Create Beautiful
              <div className="absolute -top-8 -right-12 w-16 h-16 opacity-30">
                <Award className="w-full h-full text-(--accent-400) animate-[spin_20s_linear_infinite]" />
              </div>
            </span>
            <br />
            <span className="text-(--neutral-800) dark:text-(--neutral-100)">
              Certificates in Minutes
            </span>
          </h1>

          <p className="text-xl text-(--neutral-600) dark:text-(--neutral-300) mb-10 max-w-3xl mx-auto leading-relaxed">
            Design, customize, and send professional certificates with our
            intuitive drag-and-drop editor. Batch generate hundreds at once and deliver them
            via your own Gmail SMTP. <span className="font-semibold text-(--primary-600) dark:text-(--primary-400)">Open-source and 100% free</span> to use.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button
              size="lg"
              onClick={() => router.push("/login")}
              className="text-lg px-10 py-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 hover:-translate-y-0.5 group"
              style={{
                backgroundColor: "var(--primary-500)",
                color: "white",
              }}
            >
              Get Started Free
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-10 py-6 border-2 hover:scale-105 transition-all"
              style={{
                borderColor: "var(--primary-500)",
                color: "var(--primary-600)",
              }}
              onClick={() => {
                document.getElementById("features")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
            >
              Learn More
            </Button>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap justify-center gap-8 items-center text-(--neutral-600) dark:text-(--neutral-400) text-sm mb-12">
            <div className="flex items-center gap-2 bg-white dark:bg-(--neutral-900) px-4 py-2 rounded-full shadow-md hover:shadow-lg transition-shadow">
              <Shield className="w-5 h-5 text-(--primary-500)" />
              <span className="font-medium">Secure & Private</span>
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-(--neutral-900) px-4 py-2 rounded-full shadow-md hover:shadow-lg transition-shadow">
              <Zap className="w-5 h-5 text-(--accent-500)" />
              <span className="font-medium">Lightning Fast</span>
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-(--neutral-900) px-4 py-2 rounded-full shadow-md hover:shadow-lg transition-shadow">
              <Globe className="w-5 h-5 text-(--primary-500)" />
              <span className="font-medium">Open Source</span>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto mt-16">
            <div className="bg-white/80 dark:bg-(--neutral-900)/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-(--neutral-200) dark:border-(--neutral-800)">
              <div className="text-4xl font-bold text-(--primary-600) dark:text-(--primary-400) mb-2" style={{ fontFamily: "Merriweather, serif" }}>
                100%
              </div>
              <div className="text-sm text-(--neutral-600) dark:text-(--neutral-400) font-medium">Free & Open Source</div>
            </div>
            <div className="bg-white/80 dark:bg-(--neutral-900)/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-(--neutral-200) dark:border-(--neutral-800)">
              <div className="text-4xl font-bold text-(--primary-600) dark:text-(--primary-400) mb-2" style={{ fontFamily: "Merriweather, serif" }}>
                <Zap className="w-10 h-10 inline-block" />
              </div>
              <div className="text-sm text-(--neutral-600) dark:text-(--neutral-400) font-medium">Instant Generation</div>
            </div>
            <div className="bg-white/80 dark:bg-(--neutral-900)/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-(--neutral-200) dark:border-(--neutral-800)">
              <div className="text-4xl font-bold text-(--primary-600) dark:text-(--primary-400) mb-2" style={{ fontFamily: "Merriweather, serif" }}>
                <Users className="w-10 h-10 inline-block" />
              </div>
              <div className="text-sm text-(--neutral-600) dark:text-(--neutral-400) font-medium">Batch Processing</div>
            </div>
          </div>
        </div>

        {/* Sample Certificate Preview */}
        <div className="mt-24 max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-(--primary-100) dark:bg-(--primary-900) text-(--primary-700) dark:text-(--primary-200) px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Preview
            </div>
            <h2 className="text-3xl font-bold text-(--neutral-800) dark:text-(--neutral-100)" style={{ fontFamily: "Merriweather, serif" }}>
              Professional Results
            </h2>
          </div>
          <div className="relative group">
            <div className="absolute -inset-4 bg-linear-to-r from-(--primary-200) via-(--accent-200) to-(--primary-200) dark:from-(--primary-800) dark:via-(--accent-800) dark:to-(--primary-800) rounded-3xl opacity-50 blur-2xl group-hover:opacity-75 transition-opacity"></div>
            <div className="relative bg-white dark:bg-(--neutral-900) rounded-2xl shadow-2xl border border-(--neutral-200) dark:border-(--neutral-700) overflow-hidden">
              {/* Certificate mockup rendered with CSS */}
              <div className="aspect-[1.414/1] bg-linear-to-br from-amber-50 via-white to-amber-50 dark:from-amber-950/30 dark:via-(--neutral-900) dark:to-amber-950/30 p-8 md:p-16 flex flex-col items-center justify-center text-center relative">
                <div className="absolute inset-4 border-2 border-amber-300/50 dark:border-amber-700/50 rounded-lg"></div>
                <div className="absolute inset-6 border border-amber-200/30 dark:border-amber-800/30 rounded-lg"></div>
                <Award className="w-16 h-16 text-amber-500 mb-4" />
                <p className="text-xs uppercase tracking-[0.3em] text-(--neutral-500) dark:text-(--neutral-400) mb-2">Certificate of Completion</p>
                <h3 className="text-2xl md:text-4xl font-bold text-(--neutral-800) dark:text-(--neutral-100) mb-2" style={{ fontFamily: "Merriweather, serif" }}>
                  Jane Doe
                </h3>
                <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400) mb-4 max-w-md">
                  Has successfully completed the Advanced Web Development course with distinction
                </p>
                <div className="flex items-center gap-8 text-xs text-(--neutral-500) dark:text-(--neutral-400)">
                  <div>
                    <p className="font-semibold">Date</p>
                    <p>January 15, 2026</p>
                  </div>
                  <div className="w-16 h-px bg-amber-400"></div>
                  <div>
                    <p className="font-semibold">Instructor</p>
                    <p className="italic">John Smith</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div id="features" className="mt-32 max-w-6xl mx-auto relative">
          <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-linear-to-r from-transparent via-(--primary-400) to-transparent"></div>
          
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-(--accent-100) dark:bg-(--accent-900) text-(--accent-700) dark:text-(--accent-200) px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Features
            </div>
            <h2
              className="text-4xl font-bold mb-4 text-(--neutral-800) dark:text-(--neutral-100)"
              style={{ fontFamily: "Merriweather, serif" }}
            >
              Everything You Need
            </h2>
            <p className="text-lg text-(--neutral-600) dark:text-(--neutral-300)">
              Powerful features to create stunning certificates effortlessly
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative">
            {/* Feature 1 - Upload */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--primary-100)" }}
              >
                <Upload className="w-7 h-7" style={{ color: "var(--primary-600)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Upload Templates
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Use your own certificate designs or choose from our professionally designed templates to get started instantly.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--primary-600) dark:text-(--primary-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Custom & Pre-built</span>
              </div>
            </div>

            {/* Feature 2 - Drag & Drop */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--accent-100) to-transparent dark:from-(--accent-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--accent-100)" }}
              >
                <Edit3 className="w-7 h-7" style={{ color: "var(--accent-700)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Drag & Customize
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Intuitive drag-and-drop interface to add text, signatures, and customize fonts, colors, and sizes with ease.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--accent-600) dark:text-(--accent-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Real-time Preview</span>
              </div>
            </div>

            {/* Feature 3 - Download */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--primary-100)" }}
              >
                <Download className="w-7 h-7" style={{ color: "var(--primary-600)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Download Instantly
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Export your certificates as high-quality PNG images ready to print or share digitally with recipients.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--primary-600) dark:text-(--primary-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>2x Resolution</span>
              </div>
            </div>

            {/* Feature 4 - Email */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--primary-100)" }}
              >
                <Mail className="w-7 h-7" style={{ color: "var(--primary-600)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Gmail Email Delivery
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Send certificates directly via your own Gmail SMTP. Configure your credentials once, then deliver certificates with a single click.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--primary-600) dark:text-(--primary-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Gmail SMTP Integration</span>
              </div>
            </div>

            {/* Feature 5 - Batch */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--accent-100) to-transparent dark:from-(--accent-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--accent-100)" }}
              >
                <Users className="w-7 h-7" style={{ color: "var(--accent-700)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Batch Processing
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Generate hundreds of personalized certificates at once using CSV or JSON data. Perfect for large events.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--accent-600) dark:text-(--accent-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>CSV & JSON Support</span>
              </div>
            </div>

            {/* Feature 6 - Security */}
            <div className="group bg-white dark:bg-(--neutral-900) rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-(--neutral-200) dark:border-(--neutral-800) relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-br from-(--primary-100) to-transparent dark:from-(--primary-900) opacity-50 rounded-bl-full"></div>
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform relative z-10"
                style={{ backgroundColor: "var(--primary-100)" }}
              >
                <Lock className="w-7 h-7" style={{ color: "var(--primary-600)" }} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-(--neutral-800) dark:text-(--neutral-100)">
                Secure & Private
              </h3>
              <p className="text-(--neutral-600) dark:text-(--neutral-400) leading-relaxed">
                Firebase authentication, AES-256 encrypted SMTP credentials, and per-user data isolation. Your data stays yours.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm text-(--primary-600) dark:text-(--primary-400) font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>100% Private</span>
              </div>
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div className="mt-32 max-w-6xl mx-auto relative">
          <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-linear-to-r from-transparent via-(--accent-400) to-transparent"></div>
          
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-(--primary-100) dark:bg-(--primary-900) text-(--primary-700) dark:text-(--primary-200) px-4 py-2 rounded-full text-sm font-semibold mb-4">
              How It Works
            </div>
            <h2 className="text-4xl font-bold mb-4 text-(--neutral-800) dark:text-(--neutral-100)" style={{ fontFamily: "Merriweather, serif" }}>
              Simple 3-Step Process
            </h2>
            <p className="text-lg text-(--neutral-600) dark:text-(--neutral-300)">
              Design, upload, and send -- all in minutes
            </p>
          </div>

          <div className="relative">
            <div className="hidden lg:block absolute top-12 left-[16%] w-[68%] h-0.5 bg-linear-to-r from-(--primary-200) via-(--primary-400) to-(--primary-200) dark:from-(--primary-800) dark:via-(--primary-600) dark:to-(--primary-800)"></div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
              {[
                { step: "1", title: "Design Certificate", description: "Upload a template or start from scratch. Drag and drop text, logos, and signatures with our visual editor.", icon: Edit3 },
                { step: "2", title: "Upload Recipients", description: "Import a JSON or CSV file with recipient names, emails, and custom fields for batch personalization.", icon: Users },
                { step: "3", title: "Send via Email", description: "Generate certificates and deliver them instantly through your own Gmail SMTP. Track delivery status in real time.", icon: Send },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="group text-center p-6 rounded-xl bg-white dark:bg-(--neutral-900) border-2 border-(--neutral-200) dark:border-(--neutral-800) hover:border-(--primary-400) dark:hover:border-(--primary-600) hover:shadow-xl transition-all relative hover:-translate-y-2"
                  >
                    <div
                      className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-white font-bold text-xl shadow-lg relative z-10 group-hover:scale-110 transition-transform"
                      style={{ background: `linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)` }}
                    >
                      {item.step}
                    </div>
                    <div className="mb-4 flex justify-center">
                      <Icon className="w-8 h-8 text-(--primary-500) group-hover:text-(--primary-600) transition-colors" />
                    </div>
                    <h4 className="font-bold mb-2 text-(--neutral-800) dark:text-(--neutral-100)">
                      {item.title}
                    </h4>
                    <p className="text-sm text-(--neutral-600) dark:text-(--neutral-400)">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-32 max-w-4xl mx-auto text-center relative">
          <div
            className="rounded-3xl p-12 shadow-2xl relative overflow-hidden"
            style={{ background: `linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)` }}
          >
            <div className="absolute top-0 right-0 w-64 h-64 opacity-10">
              <div className="absolute inset-0" style={{
                backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                backgroundSize: '30px 30px'
              }}></div>
            </div>
            <div className="absolute bottom-0 left-0 w-64 h-64 opacity-10">
              <Award className="w-full h-full animate-[spin_30s_linear_infinite]" />
            </div>

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-white text-sm font-semibold mb-6">
                Join Thousands of Organizations
              </div>
              <h2 className="text-4xl font-bold mb-4 text-white" style={{ fontFamily: "Merriweather, serif" }}>
                Ready to Get Started?
              </h2>
              <p className="text-xl text-white/90 mb-8">
                Create professional certificates for your organization today. <br />
                <span className="font-semibold">100% Free. Forever.</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  size="lg"
                  onClick={() => router.push("/login")}
                  className="text-lg px-12 py-6 shadow-xl hover:shadow-2xl transition-all bg-white hover:bg-white/90 hover:scale-105"
                  style={{ color: "var(--primary-600)" }}
                >
                  Start Creating Certificates
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => window.open("https://github.com/PP-Namias/CERTCRAFT", "_blank")}
                  className="text-lg px-12 py-6 shadow-xl hover:shadow-2xl transition-all border-2 border-white text-white hover:bg-white/10"
                >
                  View on GitHub
                </Button>
              </div>

              <div className="mt-8 flex items-center justify-center gap-6 text-white/80 text-sm">
                <span>Open Source</span>
                <div className="w-1 h-1 rounded-full bg-white/40"></div>
                <span>MIT License</span>
                <div className="w-1 h-1 rounded-full bg-white/40"></div>
                <span>Community Driven</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
