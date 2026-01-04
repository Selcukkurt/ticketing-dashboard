"use client";

import { useMemo, useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
  Legend,
} from "recharts";
import type { EventTicketing, TicketRelease } from "@/lib/ticketing";
import type { DailyEntry } from "@/app/events/[id]/page";

type DateRange = "7" | "14" | "30" | "all";

interface EventTimelineChartProps {
  eventId: string;
  dailyEntries: DailyEntry[];
  dailyTarget?: number;
  ticketing: EventTicketing | null;
}

interface ChartDataPoint {
  date: string;
  dateLabel: string;
  ticketsSold: number;
  revenue: number;
  target: number;
  periodName?: string;
  periodPrice?: number;
  remainingTickets?: number;
}

export function EventTimelineChart({
  eventId,
  dailyEntries,
  dailyTarget,
  ticketing,
}: EventTimelineChartProps) {
  const [dateRange, setDateRange] = useState<DateRange>("30");

  // Get all ticket periods with dates
  const ticketPeriods = useMemo(() => {
    if (!ticketing) return [];
    
    const periods: Array<{
      name: string;
      price: number;
      startDate: Date | null;
      endDate: Date | null;
      category: string;
    }> = [];

    ticketing.categories.forEach((category) => {
      category.releases.forEach((release) => {
        if (!release.enabled) return;
        
        const startDate = release.startDate ? new Date(release.startDate) : null;
        const endDate = release.endDate ? new Date(release.endDate) : null;
        
        if (startDate || endDate) {
          periods.push({
            name: release.releaseType,
            price: release.price || 0,
            startDate,
            endDate,
            category: category.categoryType,
          });
        }
      });
    });

    return periods.sort((a, b) => {
      const aStart = a.startDate?.getTime() || 0;
      const bStart = b.startDate?.getTime() || 0;
      return aStart - bStart;
    });
  }, [ticketing]);

  // Calculate chart data
  const chartData = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Determine date range
    let startDate: Date;
    const daysBack = dateRange === "all" ? 90 : parseInt(dateRange);
    startDate = new Date(today);
    startDate.setDate(startDate.getDate() - daysBack);

    // Group daily entries by date
    const entriesByDate = new Map<string, { tickets: number; revenue: number }>();
    
    dailyEntries.forEach((entry) => {
      const entryDate = new Date(entry.date);
      if (entryDate < startDate) return;
      
      const dateKey = entry.date;
      const existing = entriesByDate.get(dateKey) || { tickets: 0, revenue: 0 };
      entriesByDate.set(dateKey, {
        tickets: existing.tickets + entry.ticketsSold,
        revenue: existing.revenue + (entry.gross || 0),
      });
    });

    // Generate data points for the date range
    const data: ChartDataPoint[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= today) {
      const dateKey = currentDate.toISOString().split("T")[0];
      const entry = entriesByDate.get(dateKey) || { tickets: 0, revenue: 0 };
      
      // Find active period for this date
      const activePeriod = ticketPeriods.find((period) => {
        const date = currentDate.getTime();
        const start = period.startDate?.getTime() || 0;
        const end = period.endDate?.getTime() || Infinity;
        return date >= start && date <= end;
      });

      data.push({
        date: dateKey,
        dateLabel: currentDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        ticketsSold: entry.tickets,
        revenue: entry.revenue,
        target: dailyTarget || 0,
        periodName: activePeriod?.name,
        periodPrice: activePeriod?.price,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return data;
  }, [dailyEntries, dailyTarget, dateRange, ticketPeriods]);

  // Get today's date string
  const todayDate = useMemo(() => {
    return new Date().toISOString().split("T")[0];
  }, []);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    const data = payload[0].payload as ChartDataPoint;
    const ticketsValue = payload.find((p: any) => p.dataKey === "ticketsSold")?.value || 0;
    const targetValue = payload.find((p: any) => p.dataKey === "target")?.value || 0;

    return (
      <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-lg">
        <p className="mb-2 font-semibold text-slate-100">{data.dateLabel}</p>
        <div className="space-y-1 text-xs">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-400">Tickets Sold:</span>
            <span className="font-medium text-slate-100">{ticketsValue.toLocaleString()}</span>
          </div>
          {data.revenue > 0 && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Revenue:</span>
              <span className="font-medium text-slate-100">
                ${data.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}
          {dailyTarget && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Daily Target:</span>
              <span className="font-medium text-slate-100">{targetValue.toLocaleString()}</span>
            </div>
          )}
          {data.periodName && (
            <>
              <div className="mt-2 border-t border-slate-700 pt-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">Active Period:</span>
                  <span className="font-medium text-blue-400">{data.periodName}</span>
                </div>
                {data.periodPrice && data.periodPrice > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Period Price:</span>
                    <span className="font-medium text-slate-100">${data.periodPrice.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  // If no data, show empty state
  if (chartData.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
        <div className="flex h-[200px] items-center justify-center md:h-[240px]">
          <div className="text-center">
            <p className="text-slate-400">No sales data available yet</p>
            {ticketPeriods.length > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                Ticket periods configured: {ticketPeriods.map(p => p.name).join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Find max value for Y-axis
  const maxValue = Math.max(
    ...chartData.map(d => Math.max(d.ticketsSold, d.target)),
    dailyTarget || 0
  );

  return (
    <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Sales & Ticket Period Timeline</h2>
          {ticketPeriods.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {ticketPeriods.map((period, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-xs text-blue-400"
                >
                  <span className="font-medium">{period.name}</span>
                  {period.price > 0 && (
                    <span className="text-blue-300">${period.price.toFixed(0)}</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {(["7", "14", "30", "all"] as DateRange[]).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                dateRange === range
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800/60 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {range === "all" ? "All" : `Last ${range}d`}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[200px] md:h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          
          {/* Ticket Period Background Bands */}
          {ticketPeriods.map((period, idx) => {
            if (!period.startDate || !period.endDate) return null;
            
            const periodStartStr = period.startDate.toISOString().split("T")[0];
            const periodEndStr = period.endDate.toISOString().split("T")[0];
            
            // Find data points within the period range
            const periodDataPoints = chartData.filter(d => {
              return d.date >= periodStartStr && d.date <= periodEndStr;
            });
            
            if (periodDataPoints.length === 0) return null;
            
            const firstPoint = periodDataPoints[0];
            const lastPoint = periodDataPoints[periodDataPoints.length - 1];
            
            return (
              <ReferenceArea
                key={`period-${idx}`}
                x1={firstPoint.date}
                x2={lastPoint.date}
                fill={`rgba(59, 130, 246, ${0.12 + (idx % 3) * 0.03})`}
                stroke={`rgba(59, 130, 246, ${0.3})`}
                strokeWidth={1}
                strokeDasharray="2 2"
              />
            );
          })}

          {/* Today Marker */}
          <ReferenceLine
            x={todayDate}
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="3 3"
            label={{ value: "Today", position: "top", fill: "#f59e0b", fontSize: 10 }}
          />

          <XAxis
            dataKey="dateLabel"
            stroke="#94a3b8"
            style={{ fontSize: "11px" }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          <YAxis
            stroke="#94a3b8"
            style={{ fontSize: "11px" }}
            domain={[0, Math.max(maxValue * 1.1, 10)]}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          {/* Daily Target Line */}
          {dailyTarget && (
            <Line
              type="monotone"
              dataKey="target"
              stroke="#22c55e"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="Daily Target"
            />
          )}
          
          {/* Tickets Sold Bars */}
          <Bar
            dataKey="ticketsSold"
            fill="#3b82f6"
            radius={[4, 4, 0, 0]}
            name="Tickets Sold"
          />

          {/* Period Labels - shown in tooltip and can be added as overlay if needed */}

          <Legend
            wrapperStyle={{ color: "#94a3b8", fontSize: "12px", paddingTop: "10px" }}
          />
        </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

