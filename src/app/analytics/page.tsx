"use client";

import { AppShell } from "@/components/app-shell";
import {
  Calendar,
  Ticket,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

// Mock data for Tickets by Platform
const platformData = [
  { name: "Eventix", value: 60, tickets: 27120 },
  { name: "Xceed", value: 25, tickets: 11300 },
  { name: "Door Sales", value: 15, tickets: 6780 },
];

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b"];

// Mock data for Revenue Over Time
const revenueData = [
  { month: "Jan", revenue: 85000 },
  { month: "Feb", revenue: 92000 },
  { month: "Mar", revenue: 78000 },
  { month: "Apr", revenue: 105000 },
  { month: "May", revenue: 110000 },
  { month: "Jun", revenue: 98000 },
  { month: "Jul", revenue: 115000 },
  { month: "Aug", revenue: 120000 },
  { month: "Sep", revenue: 108000 },
  { month: "Oct", revenue: 125000 },
  { month: "Nov", revenue: 118000 },
  { month: "Dec", revenue: 120000 },
];

// Mock data for Top Events
const topEvents = [
  {
    name: "Summer Music Festival",
    city: "New York",
    ticketsSold: 4200,
    grossRevenue: 320000,
    percentSold: 84,
  },
  {
    name: "Tech Conference 2024",
    city: "Istanbul",
    ticketsSold: 750,
    grossRevenue: 112500,
    percentSold: 94,
  },
  {
    name: "Food & Wine Festival",
    city: "Istanbul",
    ticketsSold: 1100,
    grossRevenue: 88000,
    percentSold: 73,
  },
  {
    name: "Beach Party",
    city: "Bodrum",
    ticketsSold: 1200,
    grossRevenue: 72000,
    percentSold: 60,
  },
  {
    name: "Jazz Night",
    city: "Lisbon",
    ticketsSold: 300,
    grossRevenue: 45000,
    percentSold: 100,
  },
  {
    name: "Art Exhibition Opening",
    city: "London",
    ticketsSold: 480,
    grossRevenue: 36000,
    percentSold: 96,
  },
];

// Mock data for Platform Summary
const platformSummary = [
  {
    platform: "Eventix",
    ticketsSold: 27120,
    grossRevenue: 2034000,
    avgCommissionRate: 6.5,
    netAfterFees: 1901790,
  },
  {
    platform: "Xceed",
    ticketsSold: 11300,
    grossRevenue: 847500,
    avgCommissionRate: 8.0,
    netAfterFees: 779700,
  },
  {
    platform: "Door Sales",
    ticketsSold: 6780,
    grossRevenue: 508500,
    avgCommissionRate: 0,
    netAfterFees: 508500,
  },
];

export default function AnalyticsPage() {
  return (
    <AppShell title="Analytics">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Analytics</h1>
          <p className="mt-1 text-sm text-slate-400">
            Overview of Generic Music events (mock data).
          </p>
        </div>

        {/* Top KPI Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Total Events
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">24</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Calendar className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Total Tickets Sold
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  45,200
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Ticket className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Gross Ticket Revenue
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">$1.2M</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <DollarSign className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Net Ticket Income
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  $980,000
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <TrendingUp className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Tickets by Platform */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <h2 className="mb-6 text-lg font-semibold text-slate-100">
              Tickets by Platform
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={platformData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${percent ? (percent * 100).toFixed(0) : 0}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {platformData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: "8px",
                    color: "#e2e8f0",
                  }}
                  formatter={(value: number, name: string, props: any) => [
                    `${props.payload.tickets.toLocaleString()} tickets`,
                    name,
                  ]}
                />
                <Legend
                  wrapperStyle={{ color: "#94a3b8", fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue Over Time */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <h2 className="mb-6 text-lg font-semibold text-slate-100">
              Revenue Over Time
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Events Table */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="border-b border-slate-800/70 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">
              Top Events by Ticket Revenue
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Event Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    City
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tickets Sold
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Gross Revenue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    % Sold
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {topEvents.map((event, index) => (
                  <tr
                    key={index}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {event.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.city}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.ticketsSold.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      ${event.grossRevenue.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.percentSold}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Platform Summary Table */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="border-b border-slate-800/70 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">
              Platform Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Platform
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tickets Sold
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Gross Revenue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Avg Commission Rate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Net After Fees
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {platformSummary.map((platform, index) => (
                  <tr
                    key={index}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {platform.platform}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {platform.ticketsSold.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      ${platform.grossRevenue.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {platform.avgCommissionRate > 0
                        ? `${platform.avgCommissionRate}%`
                        : "N/A"}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      ${platform.netAfterFees.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
