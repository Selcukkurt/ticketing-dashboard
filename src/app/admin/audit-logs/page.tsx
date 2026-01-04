"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { useRole } from "@/context/RoleContext";
import { getAllAuditLogs, type AuditLog } from "@/lib/audit-log";

const actionLabels: Record<string, string> = {
  user_logged_in: "User Logged In",
  user_logged_out: "User Logged Out",
  user_created: "User Created",
  user_disabled: "User Disabled",
  user_enabled: "User Enabled",
  role_changed: "Role Changed",
  ticket_platform_updated: "Ticket Platform Updated",
};

export default function AdminAuditLogsPage() {
  const { role } = useRole();
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    loadLogs();
    // Refresh logs every 5 seconds
    const interval = setInterval(loadLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadLogs = () => {
    setLogs(getAllAuditLogs());
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Redirect if not manager
  if (role !== "manager") {
    return null;
  }

  return (
    <AppShell title="Admin - Audit Logs">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-100">Audit Logs</h1>
          <p className="text-sm text-slate-400">
            {logs.length} log entries
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-800/70 bg-slate-900/80">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Performed By
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-400">
                      No audit logs found
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-900/40">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                        {formatDate(log.timestamp)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-800/50 text-slate-300">
                          {actionLabels[log.action] || log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-200">
                        {log.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                        {log.performedBy}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
