"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Home,
  LayoutDashboard,
  Menu,
  Plus,
  Send,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Overview",
    icon: Home,
    description: "Platform summary & quick actions",
  },
  {
    href: "/dashboard",
    label: "Provider Dashboard",
    icon: LayoutDashboard,
    description: "Live quotas & assigned leads",
  },
  {
    href: "/request-service",
    label: "Request Service",
    icon: Send,
    description: "Submit customer enquiry",
  },
  {
    href: "/test-tools",
    label: "Test Tools",
    icon: FlaskConical,
    description: "Concurrency & idempotency suite",
  },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) => item.href === pathname) || NAV_ITEMS[0];

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => isMobile && setMobileOpen(false)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "text-blue-700"
                : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={isMobile ? "mobileActiveNav" : "desktopActiveNav"}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-blue-50/90 ring-1 ring-blue-200/70"
              />
            )}
            <Icon
              className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                isActive
                  ? "text-blue-600"
                  : "text-slate-400 group-hover:text-slate-600"
              }`}
            />
            {(!collapsed || isMobile) && (
              <span className="relative z-10 truncate">{item.label}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[#f8fafc] text-slate-900">
        {/* Desktop Sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 72 : 256 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex"
        >
          {/* Brand */}
          <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-4">
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                <Activity className="h-4 w-4" />
              </div>
              {!collapsed && (
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold tracking-tight text-slate-900">
                    Prowider
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    Lead Distribution
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {renderNavLinks(false)}

          {/* Sidebar Footer */}
          <div className="border-t border-slate-200/70 p-3">
            <div
              className={`flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200/60 ${
                collapsed ? "justify-center px-0" : ""
              }`}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-700">
                    PostgreSQL · SSE Ready
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    Round-robin active
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[2px] lg:hidden"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white shadow-xl lg:hidden"
              >
                <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-4">
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col leading-tight">
                      <span className="text-sm font-semibold text-slate-900">
                        Prowider
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Lead Distribution
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {renderNavLinks(true)}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header Bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="hidden font-medium text-slate-400 sm:inline">
                  Prowider
                </span>
                <span className="hidden text-slate-300 sm:inline">/</span>
                <h1 className="font-semibold text-slate-900">
                  {currentNav.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/dashboard"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" />
                Live Dashboard
              </Link>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/request-service"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Lead
                </Link>
              </motion.div>
            </div>
          </header>

          {/* Page Content */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
