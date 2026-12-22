"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Gauge,
  LayoutGrid,
  List,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import {
  AnimatedCounter,
  PageTransition,
  SkeletonCard,
} from "../../components/MotionPrimitives";

export default function DashboardPage() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("cards");
  const [selectedLead, setSelectedLead] = useState(null);

  const fetchDashboard = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) return;

      const text = await res.text();
      if (!text) return;

      const data = JSON.parse(text);
      setProviders(Array.isArray(data) ? data : []);
      setLastSynced(new Date());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok || !active) return;

        const text = await res.text();
        if (!text || !active) return;

        const data = JSON.parse(text);
        setProviders(Array.isArray(data) ? data : []);
        setLastSynced(new Date());
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitial();

    const eventSource = new EventSource("/api/sse");

    eventSource.onopen = () => {
      setSseConnected(true);
    };

    eventSource.onmessage = () => {
      fetchDashboard();
    };

    eventSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      active = false;
      eventSource.close();
    };
  }, [fetchDashboard]);

  const metrics = useMemo(() => {
    const totalProviders = providers.length;
    const totalAssignments = providers.reduce(
      (sum, p) => sum + (p.leadsReceived || 0),
      0
    );
    const totalQuotaRemaining = providers.reduce(
      (sum, p) => sum + Math.max(0, p.quotaRemaining || 0),
      0
    );
    const totalCapacity = totalAssignments + totalQuotaRemaining;
    const utilizationPct =
      totalCapacity > 0
        ? Math.round((totalAssignments / totalCapacity) * 100)
        : 0;

    return {
      totalProviders,
      totalAssignments,
      totalQuotaRemaining,
      utilizationPct,
    };
  }, [providers]);

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return providers;

    return providers
      .map((provider) => {
        const providerMatches = provider.name?.toLowerCase().includes(q);
        const matchingLeads = (provider.leads || []).filter(
          (lead) =>
            lead.name?.toLowerCase().includes(q) ||
            lead.phone?.toLowerCase().includes(q) ||
            lead.city?.toLowerCase().includes(q)
        );
        if (providerMatches) return provider;
        if (matchingLeads.length > 0) {
          return { ...provider, leads: matchingLeads };
        }
        return null;
      })
      .filter(Boolean);
  }, [providers, searchQuery]);

  const recentAssignments = useMemo(() => {
    const rows = [];
    for (const provider of filteredProviders) {
      for (const lead of provider.leads || []) {
        rows.push({
          key: `${provider.id}-${lead.id}`,
          providerId: provider.id,
          providerName: provider.name,
          lead,
        });
      }
    }
    return rows.sort((a, b) => (b.lead.id || 0) - (a.lead.id || 0));
  }, [filteredProviders]);

  const getQuotaBadge = (remaining) => {
    if (remaining <= 0) {
      return {
        label: "Exhausted",
        className: "bg-rose-50 text-rose-700 ring-rose-200/80",
      };
    }
    if (remaining <= 3) {
      return {
        label: "Low Quota",
        className: "bg-amber-50 text-amber-700 ring-amber-200/80",
      };
    }
    return {
      label: "Active",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    };
  };

  return (
    <PageTransition className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Provider Dashboard
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
                sseConnected
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                  : "bg-slate-100 text-slate-600 ring-slate-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sseConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              {sseConnected ? "SSE Live" : "Connecting"}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Real-time provider quotas, lead assignments, and distribution health.
            {lastSynced && (
              <span className="ml-2 text-xs text-slate-400">
                Synced {lastSynced.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-slate-500 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          Refresh Data
        </motion.button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Active Providers",
            value: metrics.totalProviders,
            icon: Users,
            sub: "Registered in pool",
            tint: "bg-blue-50 text-blue-600",
          },
          {
            label: "Leads Assigned",
            value: metrics.totalAssignments,
            icon: CheckCircle2,
            sub: "Total provider deliveries",
            tint: "bg-indigo-50 text-indigo-600",
          },
          {
            label: "Remaining Quota",
            value: metrics.totalQuotaRemaining,
            icon: Activity,
            sub: "Available slots across pool",
            tint: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Quota Utilization",
            value: metrics.utilizationPct,
            suffix: "%",
            icon: Gauge,
            sub: "Pool capacity consumed",
            tint: "bg-amber-50 text-amber-600",
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.2 }}
              className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.tint}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                {loading ? (
                  <div className="h-8 w-16 animate-pulse rounded bg-slate-100" />
                ) : (
                  <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ""} />
                )}
              </div>
              <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Quota Utilization Visualization */}
      {!loading && providers.length > 0 && (
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Provider Quota Allocation
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Assigned
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-200" />
                Remaining
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {providers.map((provider) => {
              const total =
                (provider.leadsReceived || 0) +
                Math.max(0, provider.quotaRemaining || 0);
              const pct =
                total > 0
                  ? Math.min(
                      100,
                      Math.round(((provider.leadsReceived || 0) / total) * 100)
                    )
                  : 0;

              return (
                <div
                  key={provider.id}
                  className="rounded-lg border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {provider.name}
                    </span>
                    <span className="tabular-nums text-slate-500">
                      {provider.leadsReceived}/{total}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${
                        provider.quotaRemaining <= 0
                          ? "bg-rose-500"
                          : "bg-blue-600"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter providers, leads, phones, cities..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-white p-1 shadow-2xs sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === "cards"
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Provider Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === "table"
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Assignments Table
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filteredProviders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No matching providers or leads found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search filter or submit a new lead.
          </p>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredProviders.map((provider) => {
            const badge = getQuotaBadge(provider.quotaRemaining);
            const total =
              (provider.leadsReceived || 0) +
              Math.max(0, provider.quotaRemaining || 0);
            const pct =
              total > 0
                ? Math.min(
                    100,
                    Math.round(((provider.leadsReceived || 0) / total) * 100)
                  )
                : 0;

            return (
              <motion.div
                key={provider.id}
                layout
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:border-slate-300/80 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {provider.name}
                      </h3>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">
                        #{provider.id}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>
                        Leads Received:{" "}
                        <strong className="tabular-nums text-slate-900">
                          {provider.leadsReceived}
                        </strong>
                      </span>
                      <span>
                        Remaining Quota:{" "}
                        <strong className="tabular-nums text-slate-900">
                          {provider.quotaRemaining}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      provider.quotaRemaining <= 0
                        ? "bg-rose-500"
                        : "bg-blue-600"
                    }`}
                  />
                </div>

                {/* Assigned Leads */}
                <div className="mt-4 flex-1">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Assigned Leads
                    </h4>
                    <span className="text-[11px] tabular-nums text-slate-400">
                      {provider.leads.length} total
                    </span>
                  </div>

                  {provider.leads.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-5 text-center text-xs text-slate-400">
                      No leads assigned yet
                    </div>
                  ) : (
                    <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                      {provider.leads.map((lead) => (
                        <button
                          key={lead.id}
                          type="button"
                          onClick={() =>
                            setSelectedLead({
                              ...lead,
                              providerName: provider.name,
                            })
                          }
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {lead.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Phone className="h-3 w-3 text-slate-400" />
                                {lead.phone}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-slate-400" />
                                {lead.city}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/80">
                            Lead #{lead.id}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Assigned Provider</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAssignments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-xs text-slate-400"
                    >
                      No lead assignments recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentAssignments.map(({ key, providerName, lead }) => (
                    <tr
                      key={key}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {lead.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {lead.phone}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{lead.city}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-blue-200/60">
                          {providerName}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedLead({ ...lead, providerName })
                          }
                          className="text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lead Detail Modal */}
      <AnimatePresence>
        {selectedLead && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLead(null)}
              className="fixed inset-0 bg-slate-900/25 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700">
                    Lead #{selectedLead.id}
                  </span>
                  <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                    {selectedLead.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    Phone
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                    {selectedLead.phone}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    City
                  </span>
                  <span className="text-xs font-medium text-slate-900">
                    {selectedLead.city}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                    <User className="h-3.5 w-3.5" />
                    Provider
                  </span>
                  <span className="text-xs font-medium text-blue-700">
                    {selectedLead.providerName}
                  </span>
                </div>

                {selectedLead.description && (
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <p className="mb-1 text-[11px] font-semibold text-slate-500 uppercase">
                      Description
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {selectedLead.description}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
