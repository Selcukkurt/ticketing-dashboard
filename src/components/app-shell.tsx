"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  CalendarRange,
  ChartBarBig,
  CircleUser,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  Shield,
  Users,
  FileSearch,
} from "lucide-react";
import { ReactNode } from "react";
import { useRole } from "@/context/RoleContext";
import { useAuth } from "@/context/AuthContext";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresManager?: boolean;
  requiresManagerOrOps?: boolean;
};

const allNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Events", href: "/events", icon: CalendarRange },
  { label: "Analytics", href: "/analytics", icon: ChartBarBig },
  { label: "Ticket Platforms", href: "/contracts", icon: FileText, requiresManagerOrOps: true },
  { label: "Settings", href: "/settings", icon: Settings },
];

const adminNavItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: FileSearch },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { role } = useRole();
  const { logout } = useAuth();
  
  const navItems = allNavItems.filter((item) => {
    if (item.requiresManager) {
      return role === "manager";
    }
    if (item.requiresManagerOrOps) {
      return role === "manager" || role === "ops";
    }
    return true;
  });

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-50">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-16 flex-col border-r border-slate-800/70 bg-slate-900/80 px-2 py-4 backdrop-blur md:w-60 md:px-4">
        {/* Logo at Top */}
        <div className="flex items-center justify-center px-2 py-6 md:px-4">
          <Image
            src="/gm-logo.png"
            alt="Generic Music Logo"
            width={125}
            height={125}
            className="object-contain rounded-md w-full max-w-[48px] max-h-[48px] md:max-w-[135px] md:max-h-[135px]"
          />
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
          
          {/* Admin Section - Only visible to Manager */}
          {role === "manager" && (
            <>
              <div className="my-2 border-t border-slate-800/50"></div>
              <div className="px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Shield className="h-4 w-4" />
                  <span className="hidden md:inline">Admin</span>
                </div>
              </div>
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="hidden md:inline">{item.label}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>
        {/* Brand at Bottom */}
        <div className="mt-auto px-2 py-3">
          <p className="text-xs text-slate-500 opacity-60">
            <span className="hidden md:inline">Generic Music</span>
            <span className="md:hidden">GM</span>
          </p>
        </div>
      </aside>

      <div className="flex flex-1 flex-col md:pl-60 pl-16">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-800/70 bg-slate-900/70 px-4 backdrop-blur">
          <div className="text-lg font-semibold tracking-tight text-slate-100">
            {title}
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800"
              aria-label="Profile"
            >
              <CircleUser className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 bg-slate-950/60">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

