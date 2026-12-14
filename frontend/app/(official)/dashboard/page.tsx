"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { acknowledgeDispatchCompletion, getAlerts, getFieldOfficerTasks, getReports, getShelters } from "@/lib/api";
import { Alert, Dispatch, Report, Shelter } from "@/lib/types";

type ReportQueue = "all" | "pending_verification" | "verified" | "rejected";

const dashboardCopyOverrides: Record<string, string> = {
  "high rising water ,wehicles stucked": "Rapidly rising water, vehicles stuck",
  "Road block": "No additional details provided",
  "ALl good": "All clear: Task resolved",
  "Jobs done all the task completed and all good.": "All tasks completed successfully.",
};

function dashboardCopy(value: string | null | undefined) {
  return value ? dashboardCopyOverrides[value] ?? value : value;
}

const statusClass: Record<string, string> = {
  pending_verification: "badge-warning",
  verified: "badge-success",
  rejected: "badge-danger",
};

export default function OfficialDashboard() {
  const [reports, setReports] = useState<Report[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [officerTasks, setOfficerTasks] = useState<Dispatch[]>([]);
  const [officerReportsUnavailable, setOfficerReportsUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyReport, setBusyReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportQueue, setReportQueue] = useState<ReportQueue>("all");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reportRows, shelterRows, alertRows] = await Promise.all([
        getReports(500), getShelters(), getAlerts(500),
      ]);
      setReports(reportRows);
      setShelters(shelterRows);
      setAlerts(alertRows);
      try {
        const officerTaskRows = await getFieldOfficerTasks();
        setOfficerTasks(officerTaskRows.filter((task) => task.completion_note));
        setOfficerReportsUnavailable(false);
      } catch {
        setOfficerTasks([]);
        setOfficerReportsUnavailable(true);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const openShelters = shelters.filter((shelter) => shelter.status === "open").length;
  const activeAlertRows = alerts
    .filter((alert) => alert.type !== "all_clear" && (!alert.active_until || new Date(alert.active_until).getTime() > Date.now()))
    .sort((left, right) => {
      const order = { evacuation: 0, warning: 1, resupply: 2, all_clear: 3 };
      return order[left.type] - order[right.type] || new Date(right.sent_at || 0).getTime() - new Date(left.sent_at || 0).getTime();
    });
  const activeAlerts = activeAlertRows.length;
  const pendingReports = reports.filter((report) => report.status === "pending_verification").length;
  const reportCounts: Record<ReportQueue, number> = {
    all: reports.length,
    pending_verification: pendingReports,
    verified: reports.filter((report) => report.status === "verified").length,
    rejected: reports.filter((report) => report.status === "rejected").length,
  };
  const reportQueueLabels: Record<ReportQueue, string> = {
    all: "All",
    pending_verification: "Pending",
    verified: "Verified",
    rejected: "Rejected",
  };
  const queuedReports = reportQueue === "all" ? reports : reports.filter((report) => report.status === reportQueue);
  const stats = [
    { label: "Recent reports", value: reports.length, accent: "border-t-sky-600" },
    { label: "Pending verification", value: pendingReports, accent: "border-t-amber-500" },
    { label: "Open shelters", value: openShelters, accent: "border-t-emerald-600" },
    { label: "Active alerts", value: activeAlerts, accent: "border-t-red-600" },
  ];

  const acknowledgeOfficerReport = async (task: Dispatch) => {
    setBusyReport(task.id);
    setError(null);
    try {
      const updated = await acknowledgeDispatchCompletion(task.id);
      setOfficerTasks((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not acknowledge the officer report.");
    } finally {
      setBusyReport(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      {error && <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800"><span>Could not load dashboard data: {error}</span><button onClick={() => void refresh()} className="font-semibold underline">Try again</button></div>}

      <section aria-label="Response summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((item) => <article key={item.label} className={`card border-t-4 ${item.accent} p-4 sm:p-5`}>
          <p className="text-3xl font-bold text-slate-900">{loading ? "…" : error ? "—" : item.value}</p>
          <p className="mt-1 text-sm text-slate-600">{item.label}</p>
        </article>)}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
        <section className="min-w-0">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Incident reports</h2>
            <Link href="/incidents" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">All incidents <span aria-hidden="true">→</span></Link>
          </div>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter incident reports">
            {(Object.keys(reportQueueLabels) as ReportQueue[]).map((queue) => <button key={queue} type="button" aria-pressed={reportQueue === queue} onClick={() => setReportQueue(queue)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${reportQueue === queue ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
              <span>{reportQueueLabels[queue]}</span>
              {loading
                ? <span aria-hidden="true" className="h-3.5 w-5 animate-pulse rounded-full bg-current opacity-20" />
                : <span className={`rounded-full px-1.5 py-0.5 leading-none ${reportQueue === queue ? "bg-white/20" : "bg-slate-100"}`}>{reportCounts[queue]}</span>}
            </button>)}
          </div>
          {loading ? <div role="status" aria-label="Loading reports" className="space-y-3">
            {[0, 1, 2].map((item) => <article key={item} className="card animate-pulse p-4">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1 space-y-2"><div className="h-4 w-36 rounded bg-slate-200" /><div className="h-3 w-full rounded bg-slate-100" /><div className="h-3 w-2/3 rounded bg-slate-100" /><div className="h-3 w-28 rounded bg-slate-100" /></div><div className="h-5 w-20 shrink-0 rounded-full bg-slate-100" /></div>
            </article>)}
          </div>
            : !error && queuedReports.length === 0 ? <p className="card p-5 text-sm text-slate-500">No {reportQueue === "all" ? "incident reports" : reportQueueLabels[reportQueue].toLowerCase() + " reports"} in the recent feed.</p>
              : !error && <div className="space-y-3">{queuedReports.slice(0, 5).map((report) => <article key={report.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1"><h3 className="font-semibold capitalize text-slate-900">{report.type.replace(/_/g, " ")} report</h3><p className="mt-1 line-clamp-2 text-sm text-slate-600">{dashboardCopy(report.description)}</p><p className="mt-2 text-xs text-slate-600">{new Date(report.created_at).toLocaleString()} · {report.lat.toFixed(4)}, {report.lon.toFixed(4)}</p></div>
                  <div className="flex shrink-0 flex-col items-end gap-2"><span className={`badge capitalize ${statusClass[report.status] || "badge-neutral"}`}>{report.status.replace(/_/g, " ")}</span><Link href={`/incidents?report=${encodeURIComponent(report.id)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">View report <span aria-hidden="true">→</span></Link></div>
                </div>
              </article>)}</div>}
        </section>

        <aside className="space-y-6">
          <section>
            <div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Shelter availability</h2><Link href="/official/shelters" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">All shelters <span aria-hidden="true">→</span></Link></div>
            <div className="card space-y-4 p-5">
              {loading ? <div role="status" aria-label="Loading shelters" className="animate-pulse space-y-4">
                {[0, 1, 2, 3].map((item) => <div key={item} className="space-y-2"><div className="flex justify-between gap-3"><div className="h-4 w-32 rounded bg-slate-200" /><div className="h-4 w-16 rounded bg-slate-100" /></div><div className="h-2 rounded-full bg-slate-100" /></div>)}
              </div>
                : shelters.length === 0 ? <p className="text-sm text-slate-500">No shelters are registered.</p>
                  : shelters.filter((shelter) => shelter.status === "open").slice(0, 4).map((shelter) => <div key={shelter.id}>
                    <div className="flex justify-between gap-3 text-sm"><span className="truncate text-slate-700">{shelter.name}</span><span className="shrink-0 font-semibold text-emerald-700">{shelter.available_percentage}% free</span></div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(0, Math.min(100, shelter.available_percentage))}%` }} /></div>
                  </div>)}
              <Link href="/official/shelters" className="inline-flex text-sm font-semibold text-blue-700 hover:underline">Open shelter directory →</Link>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Latest alerts</h2><Link href="/approvals" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">View emergency plans <span aria-hidden="true">→</span></Link></div>
            <div className="card divide-y divide-slate-100 p-4">
              {loading ? <div role="status" aria-label="Loading alerts" className="animate-pulse divide-y divide-slate-100">
                {[0, 1, 2].map((item) => <article key={item} className="space-y-2 py-3 first:pt-0 last:pb-0"><div className="flex items-center gap-2"><div className="h-5 w-20 rounded-full bg-slate-100" /><div className="h-3 w-24 rounded bg-slate-100" /></div><div className="h-3 w-full rounded bg-slate-200" /><div className="h-3 w-3/4 rounded bg-slate-100" /></article>)}
              </div>
                  : activeAlertRows.length === 0 ? <p className="text-sm text-slate-500">No active safety alerts.</p>
                  : activeAlertRows.slice(0, 4).map((alert) => <article key={alert.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex items-center gap-2 text-sm font-medium capitalize text-slate-800"><span className={`badge ${alert.type === "evacuation" ? "badge-danger" : alert.type === "warning" ? "badge-warning" : "badge-info"}`}>{alert.type.replace(/_/g, " ")}</span>{alert.sent_at ? <time className="text-xs font-normal text-slate-500">{new Date(alert.sent_at).toLocaleString()}</time> : null}</p><p className="mt-2 text-sm text-slate-600">{alert.message}</p>
                  </article>)}
            </div>
          </section>
        </aside>
      </div>

      <section>
        <div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Field officer work reports</h2><p className="mt-1 text-sm text-slate-500">Recent completion updates submitted from the field.</p></div><Link href="/field-officers" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">View assignments <span aria-hidden="true">→</span></Link></div>
        {officerReportsUnavailable && <p role="status" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Officer report data is unavailable because the backend has not loaded the latest routes. Restart the backend service, then refresh.</p>}
        {loading ? <p role="status" className="card p-5 text-sm text-slate-500">Loading officer reports…</p> : officerTasks.length === 0 ? <p className="card p-5 text-sm text-slate-500">No field officer completion reports yet.</p> : <div className="grid gap-3 xl:grid-cols-2">{officerTasks.slice(0, 4).map((task) => <article key={task.id} className="card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{task.assignee_name || "Field officer"}</h3><p className="mt-1 text-sm text-slate-600">{dashboardCopy(task.message)}</p><p className="mt-1 text-xs text-slate-500">Incident {task.incident_id || "unavailable"}{task.completed_at ? ` · ${new Date(task.completed_at).toLocaleString()}` : ""}</p></div><span className={`badge ${task.completion_acknowledged_at ? "badge-success" : "badge-warning"}`}>{task.completion_acknowledged_at ? "Acknowledged" : "Needs review"}</span></div>
          <p className="mt-3 whitespace-pre-wrap rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">{dashboardCopy(task.completion_note)}</p>
          {!task.completion_acknowledged_at && <button type="button" disabled={busyReport === task.id} onClick={() => void acknowledgeOfficerReport(task)} className="mt-3 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyReport === task.id ? "Saving…" : "Acknowledge report"}</button>}
        </article>)}</div>}
      </section>
    </div>
  );
}
