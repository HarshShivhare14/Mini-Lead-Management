"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";
import { PageTransition } from "../../components/MotionPrimitives";

export default function RequestServicePage() {
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    city: "",
    serviceId: "",
    description: "",
  });

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => setServices(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setServicesLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (res.ok) {
        setFeedback({
          type: "success",
          title: "Lead submitted successfully",
          message:
            "Your enquiry has been persisted and automatically distributed to 3 eligible providers.",
        });
        setForm({
          name: "",
          phone: "",
          city: "",
          serviceId: "",
          description: "",
        });
      } else {
        setFeedback({
          type: "error",
          title: "Submission blocked",
          message: data.error || "Unable to submit lead. Please check inputs.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        title: "Network error",
        message: "Could not reach the server. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Request Service
          </h2>
          <p className="text-sm text-slate-500">
            Submit a customer enquiry to trigger automatic round-robin provider
            allocation.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View live allocations
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <AnimatePresence mode="wait">
            {feedback && (
              <motion.div
                key={feedback.title + feedback.message}
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className={`mb-5 flex items-start gap-3 rounded-lg border p-3.5 text-sm ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
                    : "border-rose-200 bg-rose-50/80 text-rose-900"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
                <div className="space-y-0.5">
                  <p className="font-medium">{feedback.title}</p>
                  <p className="text-xs opacity-90">{feedback.message}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Customer Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    placeholder="e.g. Aarav Sharma"
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    placeholder="e.g. 9876543210"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    placeholder="e.g. Delhi"
                    value={form.city}
                    onChange={(e) =>
                      setForm({ ...form, city: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Service Category
                </label>
                <div className="relative">
                  <Briefcase className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    required
                    disabled={servicesLoading}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pr-8 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                    value={form.serviceId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        serviceId: e.target.value,
                      })
                    }
                  >
                    <option value="">
                      {servicesLoading ? "Loading services..." : "Select Service"}
                    </option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Requirement Description
              </label>
              <textarea
                rows={4}
                required
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                placeholder="Describe the customer's service requirement..."
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <motion.button
                whileHover={{ scale: submitting ? 1 : 1.01 }}
                whileTap={{ scale: submitting ? 1 : 0.98 }}
                disabled={submitting}
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Allocating Providers...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Submit Lead
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>

        {/* Side Info Card */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                What happens on submit?
              </h3>
            </div>

            <ol className="space-y-3 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                  1
                </span>
                <span>
                  <strong className="text-slate-800">Duplicate Check:</strong>{" "}
                  PostgreSQL enforces{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700">
                    @@unique([phone, serviceId])
                  </code>{" "}
                  so the same phone cannot submit twice for the same service.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                  2
                </span>
                <span>
                  <strong className="text-slate-800">
                    3-Provider Allocation:
                  </strong>{" "}
                  Mandatory providers are assigned first, followed by persistent
                  round-robin pool rotation within an atomic transaction.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                  3
                </span>
                <span>
                  <strong className="text-slate-800">Realtime Broadcast:</strong>{" "}
                  Connected Provider Dashboards update automatically via SSE
                  without reloading.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
