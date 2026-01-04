"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import {
  ArrowLeft,
  CalendarRange,
  TrendingUp,
  Target,
  Clock,
  BarChart3,
} from "lucide-react";
import {
  LineChart,
  Line,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

// Mock event data
const mockEvent = {
  id: "1",
  name: "Summer Music Festival",
  date: "2024-07-15",
};

// Mock sales pace data
const salesPaceData = [
  { day: "Day 1", expected: 100, actual: 120 },
  { day: "Day 2", expected: 200, actual: 180 },
  { day: "Day 3", expected: 300, actual: 340 },
  { day: "Day 4", expected: 400, actual: 420 },
  { day: "Day 5", expected: 500, actual: 480 },
  { day: "Day 6", expected: 600, actual: 650 },
  { day: "Day 7", expected: 700, actual: 720 },
  { day: "Day 8", expected: 800, actual: 850 },
  { day: "Day 9", expected: 900, actual: 920 },
  { day: "Day 10", expected: 1000, actual: 1100 },
  { day: "Day 11", expected: 1100, actual: 1250 },
  { day: "Day 12", expected: 1200, actual: 1400 },
];

// Mock day-type performance data
const dayTypePerformance = [
  { dayType: "Monday", avgSold: 85 },
  { dayType: "Tuesday", avgSold: 92 },
  { dayType: "Friday", avgSold: 145 },
  { dayType: "Saturday", avgSold: 180 },
];

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function EventAnalyticsPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <AppShell title="Analytics">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <Link
            href={`/events/${params.id}`}
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event
          </Link>
          <h1 className="text-2xl font-semibold text-slate-100">Analytics</h1>
          <p className="mt-1 text-sm text-slate-400">
            {mockEvent.name} • {formatDate(mockEvent.date)}
          </p>
        </div>

        {/* Pace Overview Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Current Pace
                </p>
                <p className="mt-2 text-2xl font-bold text-green-400">
                  +12%
                </p>
                <p className="mt-1 text-xs text-slate-400">above target</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <TrendingUp className="h-6 w-6 text-green-400" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Estimated Sold-Out
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  Jul 8
                </p>
                <p className="mt-1 text-xs text-slate-400">7 days before</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Target className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Days Remaining
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">23</p>
                <p className="mt-1 text-xs text-slate-400">until event</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Clock className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Required Daily Avg.
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">35</p>
                <p className="mt-1 text-xs text-slate-400">tickets/day</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <BarChart3 className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>
        </div>

        {/* Sales Pace Chart */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Sales Pace Comparison
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesPaceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="day"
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
              />
              <Legend
                wrapperStyle={{ color: "#94a3b8", fontSize: "12px" }}
              />
              <Line
                type="monotone"
                dataKey="expected"
                stroke="#64748b"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Expected"
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Actual"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Cumulative Capacity Section */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">
            Cumulative Capacity
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Tickets Sold</span>
              <span className="font-medium text-slate-100">4,200</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Capacity</span>
              <span className="font-medium text-slate-100">5,000</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-blue-500"
                style={{ width: "84%" }}
              />
            </div>
            <p className="text-sm text-slate-400">84% of capacity reached</p>
          </div>
        </div>

        {/* Day-Type Performance Table */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="border-b border-slate-800/70 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">
              Day-Type Performance
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Day Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Avg Sold
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {dayTypePerformance.map((day) => (
                  <tr
                    key={day.dayType}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {day.dayType}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {day.avgSold} tickets
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Insights Card */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">
            Insights
          </h2>
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-start gap-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>
                Sales are performing 12% above target, indicating strong
                demand.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>
                Weekend days (Friday, Saturday) show significantly higher sales
                volume.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>
                At current pace, event is projected to sell out 7 days before
                the event date.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>
                Consider increasing marketing efforts on weekdays to balance
                sales distribution.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}

