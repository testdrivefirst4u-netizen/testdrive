"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Clock } from "lucide-react";

interface CronHealth {
  lastRunAt: string;
  ok: boolean;
  detail: string;
}

interface JobRow {
  key: string;
  label: string;
  route: string;
  staleAfterMinutes: number;
  health: CronHealth | null;
}

// Mirrors lib/cron-health.ts's CRON_JOB_META — kept here since this is a client component.
const JOB_META: Record<string, { label: string; route: string; staleAfterMinutes: number }> = {
  test_drive_reminders:   { label: "Test drive reminders & overdue alerts", route: "/api/cron/test-drive-reminders", staleAfterMinutes: 90 },
  check_feedback_replies: { label: "Feedback email reply check (IMAP)",     route: "/api/cron/check-feedback-replies", staleAfterMinutes: 45 },
};

function timeAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function SystemHealthPage() {
  const [rows, setRows] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/system-health");
      const data = await res.json();
      const crons = data.crons ?? {};
      setRows(
        Object.entries(JOB_META).map(([key, meta]) => ({
          key,
          ...meta,
          health: crons[key] ?? null,
        }))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Health</h1>
          <p className="text-sm text-gray-500 mt-0.5">Background jobs that depend on an external cron scheduler and email credentials.</p>
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-1.5 text-sm font-semibold text-gray-600 border border-gray-200 rounded-xl px-3 py-2 hover:border-gray-300">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading…
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const staleMs = row.staleAfterMinutes * 60 * 1000;
            const isStale = !row.health || (Date.now() - new Date(row.health.lastRunAt).getTime() > staleMs);
            const isFailing = row.health && !row.health.ok;

            const state = !row.health ? "never" : isFailing ? "failing" : isStale ? "stale" : "ok";
            const styles = {
              ok:      { border: "border-emerald-100", bg: "bg-emerald-50", icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />, label: "Healthy" },
              stale:   { border: "border-amber-100",    bg: "bg-amber-50",   icon: <AlertTriangle className="w-5 h-5 text-amber-600" />, label: "Stale — hasn't run recently" },
              failing: { border: "border-red-100",      bg: "bg-red-50",    icon: <XCircle className="w-5 h-5 text-red-600" />,         label: "Last run failed" },
              never:   { border: "border-gray-200",     bg: "bg-gray-50",   icon: <AlertTriangle className="w-5 h-5 text-gray-400" />,  label: "Never run — check your cron scheduler" },
            }[state];

            return (
              <div key={row.key} className={`border rounded-2xl p-5 ${styles.border} ${styles.bg}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {styles.icon}
                    <div>
                      <p className="font-bold text-gray-900">{row.label}</p>
                      <p className="text-xs text-gray-500 font-mono mt-0.5">{row.route}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-gray-700 shrink-0">{styles.label}</span>
                </div>

                {row.health && (
                  <div className="mt-3 pt-3 border-t border-black/5 flex items-center gap-4 text-xs text-gray-600">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-gray-400" /> {timeAgo(row.health.lastRunAt)}
                    </span>
                    <span className="text-gray-400">{row.health.detail}</span>
                  </div>
                )}

                {!row.health && (
                  <p className="mt-3 pt-3 border-t border-black/5 text-xs text-gray-500">
                    Expected roughly every {row.staleAfterMinutes <= 45 ? "10-15" : "30"} minutes. Set up a scheduler (Vercel Cron, GitHub Actions, or cron-job.org) to call this route.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
