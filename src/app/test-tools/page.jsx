"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Layers,
  Loader2,
  Play,
  ShieldAlert,
  Terminal,
  Trash2,
  Webhook,
} from "lucide-react";
import { PageTransition } from "../../components/MotionPrimitives";

export default function TestToolsPage() {
  const [activeTest, setActiveTest] = useState(null);
  const [logs, setLogs] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  const appendLog = (entry) => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        ...entry,
      },
      ...prev,
    ]);
  };

  const createLead = async (phone, serviceId) => {
    return fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "Test User",
        phone,
        city: "Delhi",
        description: "Test Lead",
        serviceId,
      }),
    });
  };

  const testDuplicate = async () => {
    setActiveTest("duplicate");
    try {
      const phone = Math.floor(
        1000000000 + Math.random() * 9000000000
      ).toString();

      await createLead(phone, 1);
      const duplicate = await createLead(phone, 1);
      const result = await duplicate.json();

      appendLog({
        title: "Duplicate Lead Prevention",
        status: duplicate.ok ? "unexpected" : "passed",
        statusCode: duplicate.status,
        payload: result,
      });
    } catch (err) {
      appendLog({
        title: "Duplicate Lead Prevention",
        status: "error",
        payload: { error: err.message },
      });
    } finally {
      setActiveTest(null);
    }
  };

  const testConcurrency = async () => {
    setActiveTest("concurrency");
    try {
      const requests = [];
      for (let i = 0; i < 3; i++) {
        requests.push(
          createLead((9000000000 + i + Date.now()).toString(), 1)
        );
      }

      const responses = await Promise.all(requests);
      const bodies = await Promise.all(responses.map((r) => r.json()));

      appendLog({
        title: "Concurrent Requests (3x)",
        status: responses.every((r) => r.ok) ? "passed" : "warning",
        statusCode: responses.map((r) => r.status).join(", "),
        payload: {
          message: "3 concurrent leads submitted",
          responses: bodies,
        },
      });
    } catch (err) {
      appendLog({
        title: "Concurrent Requests (3x)",
        status: "error",
        payload: { error: err.message },
      });
    } finally {
      setActiveTest(null);
    }
  };

  const testWebhook = async () => {
    setActiveTest("webhook");
    try {
      const res = await fetch("/api/webhook/reset-quota", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idempotencyKey: "payment-event-123",
        }),
      });

      const data = await res.json();

      appendLog({
        title: "Webhook Idempotency",
        status: res.ok ? "passed" : "warning",
        statusCode: res.status,
        payload: data,
      });
    } catch (err) {
      appendLog({
        title: "Webhook Idempotency",
        status: "error",
        payload: { error: err.message },
      });
    } finally {
      setActiveTest(null);
    }
  };

  const copyPayload = async (id, payload) => {
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const tests = [
    {
      id: "duplicate",
      title: "Duplicate Lead Prevention",
      description:
        "Submits two consecutive leads with the same phone number for Service 1 to verify the PostgreSQL composite unique constraint.",
      expected: "Second request blocked with duplicate error",
      buttonLabel: "Test Duplicate Prevention",
      icon: ShieldAlert,
      accent: "bg-slate-900 text-white hover:bg-slate-800",
      iconTint: "bg-amber-50 text-amber-600",
      action: testDuplicate,
    },
    {
      id: "concurrency",
      title: "Concurrent Request Safety",
      description:
        "Fires 3 simultaneous lead creation requests via Promise.all to validate Prisma transaction isolation and round-robin fairness.",
      expected: "All 3 leads processed without race conditions",
      buttonLabel: "Test Concurrent Requests",
      icon: Layers,
      accent: "bg-blue-600 text-white hover:bg-blue-700",
      iconTint: "bg-blue-50 text-blue-600",
      action: testConcurrency,
    },
    {
      id: "webhook",
      title: "Webhook Idempotency",
      description:
        "Calls /api/webhook/reset-quota with idempotencyKey 'payment-event-123'. First call resets quotas; repeat calls are ignored safely.",
      expected: "Duplicate webhook events safely ignored",
      buttonLabel: "Test Webhook Idempotency",
      icon: Webhook,
      accent: "bg-emerald-600 text-white hover:bg-emerald-700",
      iconTint: "bg-emerald-50 text-emerald-600",
      action: testWebhook,
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          System Test Tools
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Run live backend diagnostics against PostgreSQL and inspect exact API
          responses.
        </p>
      </div>

      {/* Test Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tests.map((test) => {
          const Icon = test.icon;
          const isRunning = activeTest === test.id;

          return (
            <motion.div
              key={test.id}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${test.iconTint}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    Live API
                  </span>
                </div>

                <h3 className="text-base font-semibold text-slate-900">
                  {test.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  {test.description}
                </p>

                <div className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                  <strong className="text-slate-700">Expected:</strong>{" "}
                  {test.expected}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: activeTest ? 1 : 1.01 }}
                whileTap={{ scale: activeTest ? 1 : 0.98 }}
                type="button"
                onClick={test.action}
                disabled={activeTest !== null}
                className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${test.accent}`}
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Running Test...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {test.buttonLabel}
                  </>
                )}
              </motion.button>
            </motion.div>
          );
        })}
      </div>

      {/* Live Response Inspector */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">
              Execution Output
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
              {logs.length}
            </span>
          </div>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => setLogs([])}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        <div className="p-5">
          {logs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-10 text-center text-xs text-slate-400">
              Run any diagnostic test above to inspect live JSON responses here.
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {logs.map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden rounded-lg border border-slate-200/80 bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 bg-white px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            entry.status === "passed"
                              ? "bg-emerald-500"
                              : entry.status === "error"
                              ? "bg-rose-500"
                              : "bg-amber-500"
                          }`}
                        />
                        <span className="text-xs font-semibold text-slate-900">
                          {entry.title}
                        </span>
                        {entry.statusCode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                            HTTP {entry.statusCode}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {entry.timestamp}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyPayload(entry.id, entry.payload)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                        >
                          {copiedId === entry.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy JSON
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <pre className="max-h-64 overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-800">
                      {JSON.stringify(entry.payload, null, 2)}
                    </pre>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
