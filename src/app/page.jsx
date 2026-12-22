"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Database,
  FlaskConical,
  LayoutDashboard,
  RefreshCw,
  Send,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { PageTransition } from "../components/MotionPrimitives";

const PRIMARY_MODULES = [
  {
    href: "/dashboard",
    title: "Provider Dashboard",
    description:
      "Monitor remaining monthly quotas, track assigned leads per provider, and watch real-time updates via Server-Sent Events.",
    icon: LayoutDashboard,
    badge: "Live SSE",
    accent: "bg-blue-50 text-blue-600 ring-blue-200/70",
    cta: "Open Dashboard",
  },
  {
    href: "/request-service",
    title: "Request Service",
    description:
      "Submit a customer service enquiry. Leads are validated against composite uniqueness rules and distributed to 3 providers.",
    icon: Send,
    badge: "Public Form",
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
    cta: "Submit New Lead",
  },
  {
    href: "/test-tools",
    title: "System Test Tools",
    description:
      "Verify duplicate prevention constraints, concurrent transaction safety, and webhook idempotency directly from the UI.",
    icon: FlaskConical,
    badge: "Diagnostics",
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    cta: "Run Diagnostics",
  },
];

const ARCHITECTURE_PILLARS = [
  {
    title: "3 Providers Per Lead",
    detail: "Mandatory rules + persistent round-robin pool allocation.",
    icon: RefreshCw,
  },
  {
    title: "Duplicate Protection",
    detail: "Database-level composite unique constraint on phone & service.",
    icon: ShieldCheck,
  },
  {
    title: "ACID Transactions",
    detail: "Concurrency-safe Prisma transactions prevent quota overflow.",
    icon: Database,
  },
  {
    title: "Real-Time Sync",
    detail: "Instant dashboard refresh over SSE without manual reloads.",
    icon: Zap,
  },
];

export default function HomePage() {
  return (
    <PageTransition className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-50/80 blur-3xl" />
        <div className="relative max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-blue-50/80 px-3 py-1 text-xs font-medium text-blue-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Next.js · Prisma ORM · PostgreSQL · SSE
          </div>

          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Provider Lead Management System
          </h2>

          <p className="text-base leading-relaxed text-slate-600">
            Full-stack lead allocation platform with real-time dashboard
            synchronization, fair round-robin distribution, monthly quota
            tracking, and concurrency-safe database transactions.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                <LayoutDashboard className="h-4 w-4" />
                Open Provider Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/request-service"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Send className="h-4 w-4 text-slate-500" />
                Request Service
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Route Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-tight text-slate-900">
            Platform Workspaces
          </h3>
          <span className="text-xs text-slate-500">
            3 core modules available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRIMARY_MODULES.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <motion.div
                key={mod.href}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.22 }}
                whileHover={{ y: -3 }}
                className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:border-slate-300/90 hover:shadow-md"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ring-1 ${mod.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {mod.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-base font-semibold text-slate-900">
                      {mod.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {mod.description}
                    </p>
                  </div>
                </div>

                <Link
                  href={mod.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors group-hover:text-blue-700"
                >
                  {mod.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Architecture Highlights */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Backend Guarantees
          </h3>
          <span className="text-xs text-slate-400">
            Enforced at database &amp; API level
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-blue-600 ring-1 ring-slate-200/70">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-500">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PageTransition>
  );
}
