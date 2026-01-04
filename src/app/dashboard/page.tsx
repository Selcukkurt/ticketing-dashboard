"use client";

import { AppShell } from "@/components/app-shell";
import { Calendar, Ticket, DollarSign, Users } from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Mock data for Revenue Over Time (12 months)
const revenueData = [
  { month: "Jan", revenue: 850000 },
  { month: "Feb", revenue: 920000 },
  { month: "Mar", revenue: 780000 },
  { month: "Apr", revenue: 1050000 },
  { month: "May", revenue: 1100000 },
  { month: "Jun", revenue: 980000 },
  { month: "Jul", revenue: 1150000 },
  { month: "Aug", revenue: 1200000 },
  { month: "Sep", revenue: 1080000 },
  { month: "Oct", revenue: 1250000 },
  { month: "Nov", revenue: 1180000 },
  { month: "Dec", revenue: 1200000 },
];

// Mock data for Events by City
const cityEventsData = [
  { city: "Istanbul", events: 32 },
  { city: "Lisbon", events: 28 },
  { city: "New York", events: 24 },
  { city: "Bodrum", events: 18 },
  { city: "London", events: 22 },
];

export default function DashboardPage() {
  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Events */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 transition hover:border-slate-700/70 hover:bg-slate-900/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Total Events
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-100">124</p>
              <p className="mt-1 text-xs text-slate-400">+8% vs last month</p>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-3">
              <Calendar className="h-6 w-6 text-slate-300" />
            </div>
          </div>
        </div>

        {/* Tickets Sold */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 transition hover:border-slate-700/70 hover:bg-slate-900/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Tickets Sold
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-100">45,200</p>
              <p className="mt-1 text-xs text-slate-400">+12% vs last month</p>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-3">
              <Ticket className="h-6 w-6 text-slate-300" />
            </div>
          </div>
        </div>

        {/* Net Revenue */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 transition hover:border-slate-700/70 hover:bg-slate-900/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Net Revenue
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-100">$1.2M</p>
              <p className="mt-1 text-xs text-slate-400">+24% vs last month</p>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-3">
              <DollarSign className="h-6 w-6 text-slate-300" />
            </div>
          </div>
        </div>

        {/* Avg. Attendance */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 transition hover:border-slate-700/70 hover:bg-slate-900/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Avg. Attendance
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-100">88%</p>
              <p className="mt-1 text-xs text-slate-400">-2% vs last month</p>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-3">
              <Users className="h-6 w-6 text-slate-300" />
            </div>
          </div>
        </div>
        </div>

        {/* Revenue Over Time Chart */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Revenue Over Time
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="month"
                stroke="#94a3b8"
                style={{ fontSize: "12px" }}
              />
              <YAxis
                stroke="#94a3b8"
                style={{ fontSize: "12px" }}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  color: "#e2e8f0",
                }}
                formatter={(value: number) => [
                  `$${(value / 1000).toFixed(0)}k`,
                  "Revenue",
                ]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Events by City Chart */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Events by City
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={cityEventsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="city"
                stroke="#94a3b8"
                style={{ fontSize: "12px" }}
              />
              <YAxis stroke="#94a3b8" style={{ fontSize: "12px" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  color: "#e2e8f0",
                }}
                formatter={(value: number) => [value, "Events"]}
              />
              <Bar
                dataKey="events"
                fill="#3b82f6"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </AppShell>
  );
}

