"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Home, Mail, Layout, Video, ChevronRight, HelpCircle, Settings } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const CertificateIcon = () => (
  <Image
    src="/logo.png"
    alt="Certificate"
    width={20}
    height={20}
    className="object-contain"
  />
);

export default function SidebarNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const navigationItems = [
    {
      name: "Dashboard",
      icon: Home,
      path: "/dashboard",
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      name: "Generator",
      icon: CertificateIcon,
      path: "/generator",
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
    {
      name: "Templates",
      icon: Layout,
      path: "/templates",
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
    {
      name: "Email Queue",
      icon: Mail,
      path: "/email-queue",
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      name: "Tutorials",
      icon: Video,
      path: "/tutorials",
      color: "text-pink-600 dark:text-pink-400",
      bgColor: "bg-pink-100 dark:bg-pink-900/30",
    },
    {
      name: "Settings",
      icon: Settings,
      path: "/settings",
      color: "text-gray-600 dark:text-gray-400",
      bgColor: "bg-gray-100 dark:bg-gray-900/30",
    },
  ];

  const showExpanded = isExpanded || isHovering;

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className="hidden lg:flex fixed left-0 top-0 h-screen z-50"
      >
        <motion.aside
          animate={{ width: showExpanded ? 280 : 80 }}
          transition={{ duration: 0.3, type: "spring", stiffness: 300, damping: 30 }}
          className="h-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl shadow-2xl border-r border-gray-200/50 dark:border-zinc-700/50 flex flex-col overflow-hidden"
        >
          {/* Logo Section */}
          <div className="p-4 border-b border-gray-200/50 dark:border-zinc-700/50">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, #3b82f6 0%, #9333ea 100%)" }}>
                <Image
                  src="/logo.png"
                  alt="CERTCRAFT Logo"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <AnimatePresence>
                {showExpanded && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <h2 className="font-bold text-lg text-gray-800 dark:text-gray-100 whitespace-nowrap" style={{ fontFamily: "Merriweather, serif" }}>
                      CERTCRAFT
                    </h2>
                    <p className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      Certificate Generator
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <motion.button
                  key={item.path}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => router.push(item.path)}
                  className={`group relative w-full flex items-center gap-3 px-3 py-3.5 rounded-xl transition-all font-medium ${
                    isActive
                      ? `${item.bgColor} ${item.color} shadow-md`
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50"
                  }`}
                >
                  <div className="w-6 h-6 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  
                  <AnimatePresence>
                    {showExpanded && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-sm whitespace-nowrap overflow-hidden"
                      >
                        {item.name}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {/* Active indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActiveIndicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full"
                      style={{ background: "linear-gradient(135deg, #3b82f6 0%, #9333ea 100%)" }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* User Section */}
          <div className="p-3 border-t border-gray-200/50 dark:border-zinc-700/50 space-y-2">
            <AnimatePresence>
              {showExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const event = new CustomEvent('showTour');
                      globalThis.dispatchEvent(event);
                    }}
                    className="w-full justify-start text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 mb-2"
                  >
                    <HelpCircle className="w-4 h-4 mr-2" />
                    Show Guide
                  </Button>

                  <div className="p-3 rounded-xl border border-blue-200 dark:border-purple-700/50 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30">
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">
                      Logged in as
                    </p>
                    <p className="text-sm font-semibold truncate mb-2 text-gray-800 dark:text-gray-100">
                      {user?.displayName || user?.email}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={logout}
                      className="w-full hover:bg-red-50 hover:text-red-600 hover:border-red-300 dark:hover:bg-red-900/20 dark:hover:text-red-400 dark:hover:border-red-700 text-xs"
                    >
                      Logout
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!showExpanded && (
              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg" style={{ background: "linear-gradient(135deg, #3b82f6 0%, #9333ea 100%)" }}>
                  {user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
              </div>
            )}
          </div>

          {/* Toggle Button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="absolute -right-3 top-6 w-6 h-6 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center"
          >
            <motion.div
              animate={{ rotate: showExpanded ? 180 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </motion.div>
          </button>
        </motion.aside>
      </motion.div>

      {/* Mobile Bottom Navigation */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border-t border-gray-200/50 dark:border-zinc-700/50 shadow-2xl"
      >
        <nav className="flex justify-around items-center py-2 px-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;

            return (
              <motion.button
                key={item.path}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push(item.path)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
                  isActive
                    ? `${item.bgColor} ${item.color}`
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{item.name}</span>
              </motion.button>
            );
          })}
        </nav>
      </motion.div>
    </>
  );
}
