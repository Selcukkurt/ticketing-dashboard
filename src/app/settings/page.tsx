"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/context/AuthContext";
import { useRole } from "@/context/RoleContext";
import {
  getNotificationPreferences,
  getUserByEmail,
  NotificationPreferences,
  setNotificationPreferences,
} from "@/lib/user-management";
import { useRouter } from "next/navigation";

const roleLabels = {
  manager: "Manager",
  ops: "Operations",
  venue: "Venue Partner",
};

export default function SettingsPage() {
  const { currentUser } = useAuth();
  const { role } = useRole();
  const router = useRouter();
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [language, setLanguage] = useState<"en" | "tr">("en");
  const [notificationPrefs, setNotificationPrefsState] = useState<NotificationPreferences>({
    eventUpdates: true,
    ticketSalesUpdates: true,
    systemAlerts: true,
    weeklySummary: true,
  });

  const fullUser = useMemo(() => {
    if (!currentUser) return null;
    return getUserByEmail(currentUser.email);
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const prefs = getNotificationPreferences(currentUser.email);
    setNotificationPrefsState(prefs);
  }, [currentUser]);

  const lastLogin = fullUser?.lastLogin;
  const lastLoginDevice = fullUser?.lastLoginDevice || "This device";

  const handleNotificationToggle = (key: keyof NotificationPreferences) => {
    if (!currentUser) return;
    const updated = { ...notificationPrefs, [key]: !notificationPrefs[key] };
    setNotificationPrefsState(updated);
    setNotificationPreferences(currentUser.email, updated);
  };

  const handleLogoutAll = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    window.dispatchEvent(new Event("userDataChanged"));
    router.push("/login");
  };

  const formatDateTime = (dateString?: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString();
  };

  return (
    <AppShell title="Settings">
      <div className="space-y-6">
        {/* Account Info (read-only) */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Account Info</h2>
          <div className="space-y-3 text-sm text-slate-200">
            <div>
              <p className="text-slate-400">Name</p>
              <p className="font-medium">{currentUser?.name || "—"}</p>
            </div>
            <div>
              <p className="text-slate-400">Email</p>
              <p className="font-medium">{currentUser?.email || "—"}</p>
            </div>
            <div>
              <p className="text-slate-400">Role</p>
              <p className="font-medium">{roleLabels[role] || "—"}</p>
            </div>
            <div>
              <p className="text-slate-400">Last Login</p>
              <p className="font-medium">
                {formatDateTime(lastLogin)} <span className="text-slate-500">({lastLoginDevice})</span>
              </p>
            </div>
          </div>
        </div>

        {/* Security / Sessions */}
        <div className="space-y-4 rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-slate-100">Security</h2>
          <div className="space-y-2 text-sm text-slate-200">
            <div>
              <p className="text-slate-400">Active Sessions</p>
              <p className="font-medium">Current device (mock)</p>
            </div>
            <button
              type="button"
              onClick={handleLogoutAll}
              className="rounded-lg bg-red-100 px-4 py-2.5 text-sm font-medium text-red-900 transition hover:bg-red-200"
            >
              Log out from all sessions
            </button>
          </div>
        </div>

        {/* Change Password (mock form) */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Change Password</h2>
          <form className="space-y-4 text-sm text-slate-200">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Current Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                placeholder="Enter current password"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  New Password
                </label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="Enter new password"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="Re-enter new password"
                />
              </div>
            </div>
            <button
              type="button"
              className="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-200"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Notifications */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Notifications</h2>
          <div className="space-y-3 text-sm text-slate-200">
            {(
              [
                ["eventUpdates", "Event updates"],
                ["ticketSalesUpdates", "Ticket sales updates"],
                ["systemAlerts", "Platform / system alerts"],
                ["weeklySummary", "Weekly summary"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3"
              >
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => handleNotificationToggle(key)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    notificationPrefs[key] ? "bg-blue-600" : "bg-slate-700"
                  }`}
                  aria-pressed={notificationPrefs[key]}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      notificationPrefs[key] ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </label>
            ))}
          </div>
        </div>

        {/* Preferences */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Preferences</h2>
          <div className="grid gap-4 md:grid-cols-2 text-sm text-slate-200">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Theme
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as "system" | "light" | "dark")}
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "tr")}
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              >
                <option value="en">English</option>
                <option value="tr">Türkçe</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
