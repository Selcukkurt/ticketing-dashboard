"use client";

import { AppShell } from "@/components/app-shell";
import { Ticket, DollarSign, TrendingUp, Percent, ArrowUpDown, BarChart3 } from "lucide-react";
import { useRole } from "@/context/RoleContext";
import Link from "next/link";
import { useState, useMemo } from "react";
import { platforms as initialPlatforms, TicketPlatform, PlatformStatus, findPlatformById } from "@/lib/platforms";
import { mockEvents, TAX_RATE } from "@/lib/mock-events";

const statusColors: Record<PlatformStatus, string> = {
  Active: "bg-green-500/20 text-green-400 border-green-500/30",
  "Expiring Soon": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  Expired: "bg-red-500/20 text-red-400 border-red-500/30",
};

type SortField = "tickets" | "gross" | "net";
type SortDirection = "asc" | "desc";

type PlatformPerformance = {
  platform: TicketPlatform;
  totalEvents: number;
  ticketsSold: number;
  grossRevenue: number;
  platformEarnings: number;
  taxes: number;
  netRevenue: number;
};

export default function TicketPlatformsPage() {
  const { role } = useRole();
  const [platforms] = useState<TicketPlatform[]>(initialPlatforms);
  const [selectedYear, setSelectedYear] = useState<number | "all">(2024);
  const [statusFilter, setStatusFilter] = useState<PlatformStatus | "All">("All");
  const [activeTab, setActiveTab] = useState<"sales" | "financials">("sales");
  const [sortField, setSortField] = useState<SortField>("tickets");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  // Access control: Manager and Operations can view ticket platforms
  if (role !== "manager" && role !== "ops") {
    return (
      <AppShell title="Ticket Platforms">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">Access Denied</h2>
            <p className="mb-6 text-sm text-slate-400">You do not have permission to view this page.</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Go back to Dashboard
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  // Filter events by year
  const filteredEvents = useMemo(() => {
    if (selectedYear === "all") {
      return mockEvents;
    }
    return mockEvents.filter((event) => {
      const eventYear = new Date(event.date).getFullYear();
      return eventYear === selectedYear;
    });
  }, [selectedYear]);

  // Filter platforms by status
  const filteredPlatforms = useMemo(() => {
    if (statusFilter === "All") {
      return platforms;
    }
    return platforms.filter((p) => p.status === statusFilter);
  }, [platforms, statusFilter]);

  // Calculate platform performance
  const platformPerformance = useMemo(() => {
    const performance: PlatformPerformance[] = [];

    filteredPlatforms.forEach((platform) => {
      const platformEvents = filteredEvents.filter((e) => e.platformId === platform.id);

      const totalEvents = platformEvents.length;
      const ticketsSold = platformEvents.reduce((sum, e) => sum + e.ticketsSold, 0);
      const grossRevenue = platformEvents.reduce((sum, e) => sum + e.grossRevenue, 0);

      // Calculate platform earnings per event
      const platformEarnings = platformEvents.reduce((sum, event) => {
        const commission = event.grossRevenue * (platform.commissionRate / 100);
        const cardFee = event.grossRevenue * (platform.cardPaymentFee / 100);
        const serviceFee = platform.serviceFeeRate
          ? event.grossRevenue * (platform.serviceFeeRate / 100)
          : 0;
        return sum + commission + cardFee + serviceFee;
      }, 0);

      const taxes = platformEvents.reduce((sum, e) => sum + e.grossRevenue * TAX_RATE, 0);
      const netRevenue = grossRevenue - platformEarnings - taxes;

      performance.push({
        platform,
        totalEvents,
        ticketsSold,
        grossRevenue,
        platformEarnings,
        taxes,
        netRevenue,
      });
    });

    return performance;
  }, [filteredPlatforms, filteredEvents]);

  // Sort platform performance (default: tickets DESC)
  const sortedPerformance = useMemo(() => {
    const sorted = [...platformPerformance];
    sorted.sort((a, b) => {
      let aValue: number;
      let bValue: number;

      switch (sortField) {
        case "tickets":
          aValue = a.ticketsSold;
          bValue = b.ticketsSold;
          break;
        case "gross":
          aValue = a.grossRevenue;
          bValue = b.grossRevenue;
          break;
        case "net":
          aValue = a.netRevenue;
          bValue = b.netRevenue;
          break;
        default:
          return 0;
      }

      if (sortDirection === "asc") {
        return aValue - bValue;
      }
      return bValue - aValue;
    });

    return sorted;
  }, [platformPerformance, sortField, sortDirection]);

  // Calculate top-level KPIs
  const kpis = useMemo(() => {
    const totalTicketsSold = platformPerformance.reduce((sum, p) => sum + p.ticketsSold, 0);
    const totalGrossRevenue = platformPerformance.reduce((sum, p) => sum + p.grossRevenue, 0);
    const totalPlatformEarnings = platformPerformance.reduce((sum, p) => sum + p.platformEarnings, 0);
    const totalNetRevenue = platformPerformance.reduce((sum, p) => sum + p.netRevenue, 0);

    return {
      totalTicketsSold,
      totalGrossRevenue,
      totalPlatformEarnings,
      totalNetRevenue,
    };
  }, [platformPerformance]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const handlePlatformSelect = (platformId: string) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(platformId)) {
        return prev.filter((id) => id !== platformId);
      }
      if (prev.length < 2) {
        return [...prev, platformId];
      }
      return prev;
    });
  };

  // Get comparison data
  const comparisonData = useMemo(() => {
    return selectedPlatforms
      .map((id) => {
        const perf = platformPerformance.find((p) => p.platform.id === id);
        if (!perf) return null;

        return perf;
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [selectedPlatforms, platformPerformance]);

  return (
    <AppShell title="Ticket Platforms">
      <div className="space-y-6 mx-auto w-full max-w-7xl px-2 sm:px-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-100">Ticket Platforms Analytics</h1>
            <p className="mt-1 text-sm text-slate-400">Sales performance, financial metrics, and platform comparison.</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-400">Year:</label>
            <select
              value={selectedYear}
              onChange={(e) => {
                const value = e.target.value;
                setSelectedYear(value === "all" ? "all" : Number(value));
              }}
              className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
            >
              <option value="all">All</option>
              <option value={2023}>2023</option>
              <option value={2024}>2024</option>
              <option value={2025}>2025</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-400">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as PlatformStatus | "All")}
              className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Expiring Soon">Expiring Soon</option>
              <option value="Expired">Expired</option>
            </select>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Total Tickets Sold</p>
                <p className="mt-2 text-2xl font-bold text-slate-100">{kpis.totalTicketsSold.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Ticket className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</p>
                <p className="mt-2 text-2xl font-bold text-slate-100">{formatCurrency(kpis.totalGrossRevenue)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <DollarSign className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Platform Earnings</p>
                <p className="mt-2 text-2xl font-bold text-slate-300">{formatCurrency(kpis.totalPlatformEarnings)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <Percent className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Net Revenue</p>
                <p className="mt-2 text-2xl font-bold text-green-400">{formatCurrency(kpis.totalNetRevenue)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <TrendingUp className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800/70">
          <button
            onClick={() => setActiveTab("sales")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "sales"
                ? "border-b-2 border-slate-300 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Ticket Sales
          </button>
          <button
            onClick={() => setActiveTab("financials")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "financials"
                ? "border-b-2 border-slate-300 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Financials
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "sales" ? (
          <div className="space-y-6">
            {/* Ticket Sales - Bar/Ranking View */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Platform Ticket Sales Ranking</h2>
              <div className="space-y-4">
                {sortedPerformance.map((perf, index) => {
                  const maxTickets = Math.max(...sortedPerformance.map(p => p.ticketsSold), 1);
                  const percentage = (perf.ticketsSold / maxTickets) * 100;
                  const isTop = index === 0 && sortField === "tickets" && sortDirection === "desc";
                  
                  return (
                    <div key={perf.platform.id} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                            isTop 
                              ? "bg-green-500/20 text-green-400 border border-green-500/30"
                              : "bg-slate-800 text-slate-400"
                          }`}>
                            {index + 1}
                          </span>
                          <span className="font-medium text-slate-100">{perf.platform.platform}</span>
                          {isTop && (
                            <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-xs font-medium text-green-400 border border-green-500/30">
                              Top Performer
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-slate-100">{perf.ticketsSold.toLocaleString()} tickets</span>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isTop ? "bg-green-500" : "bg-blue-500"
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Financials Table */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800/70">
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Platform</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Events</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Commission</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Card Fee</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Service Fee</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Platform Earnings</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Taxes</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                        <button
                          onClick={() => handleSort("net")}
                          className="flex items-center gap-1 hover:text-slate-200"
                        >
                          Net Revenue
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {sortedPerformance.map((perf) => {
                      const platformEvents = filteredEvents.filter((e) => e.platformId === perf.platform.id);
                      const commission = platformEvents.reduce((sum, e) => {
                        return sum + e.grossRevenue * (perf.platform.commissionRate / 100);
                      }, 0);
                      const cardFee = platformEvents.reduce((sum, e) => {
                        return sum + e.grossRevenue * (perf.platform.cardPaymentFee / 100);
                      }, 0);
                      const serviceFee = perf.platform.serviceFeeRate
                        ? platformEvents.reduce((sum, e) => {
                            return sum + e.grossRevenue * (perf.platform.serviceFeeRate! / 100);
                          }, 0)
                        : 0;

                      return (
                        <tr key={perf.platform.id} className="transition hover:bg-slate-800/30">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-slate-100">{perf.platform.platform}</span>
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[perf.platform.status]}`}
                              >
                                {perf.platform.status}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-300">{perf.totalEvents}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(perf.grossRevenue)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(commission)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(cardFee)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(serviceFee)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(perf.platformEarnings)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(perf.taxes)}</td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-slate-100">{formatCurrency(perf.netRevenue)}</td>
                          <td className="px-6 py-4 text-right">
                            <Link
                              href={`/contracts/${perf.platform.id}`}
                              className="text-xs font-medium text-blue-400 hover:text-blue-300"
                            >
                              View details
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {sortedPerformance.length === 0 && (
                <div className="px-6 py-12 text-center text-slate-400">
                  No platforms found matching the selected filters.
                </div>
              )}
            </div>

            {/* Totals Row */}
            {sortedPerformance.length > 0 && (
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-400">Total Gross Revenue</p>
                    <p className="mt-1 text-lg font-semibold text-slate-100">{formatCurrency(kpis.totalGrossRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Total Platform Earnings</p>
                    <p className="mt-1 text-lg font-semibold text-slate-300">{formatCurrency(kpis.totalPlatformEarnings)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Total Taxes</p>
                    <p className="mt-1 text-lg font-semibold text-slate-300">
                      {formatCurrency(platformPerformance.reduce((sum, p) => sum + p.taxes, 0))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Total Net Revenue</p>
                    <p className="mt-1 text-lg font-semibold text-green-400">{formatCurrency(kpis.totalNetRevenue)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Platform Comparison Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">Platform Comparison</h2>
          
          {/* Platform Selection */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Select Platforms to Compare (max 2)
            </label>
            <div className="flex flex-wrap gap-2">
              {filteredPlatforms.map((platform) => (
                <button
                  key={platform.id}
                  onClick={() => handlePlatformSelect(platform.id)}
                  disabled={!selectedPlatforms.includes(platform.id) && selectedPlatforms.length >= 2}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    selectedPlatforms.includes(platform.id)
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-800/70 bg-slate-900/60 text-slate-300 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  }`}
                >
                  {platform.platform}
                </button>
              ))}
            </div>
          </div>

          {/* Comparison Cards */}
          {comparisonData.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {comparisonData.map((data) => {
                const otherData = comparisonData.find((d) => d.platform.id !== data.platform.id);
                
                return (
                  <div key={data.platform.id} className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-100">{data.platform.platform}</h3>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[data.platform.status]}`}
                      >
                        {data.platform.status}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-3 py-2">
                        <span className="text-sm text-slate-400">Tickets Sold</span>
                        <span className={`text-sm font-semibold ${
                          !otherData || data.ticketsSold >= otherData.ticketsSold
                            ? "text-slate-100"
                            : "text-slate-400"
                        }`}>
                          {data.ticketsSold.toLocaleString()}
                          {otherData && data.ticketsSold > otherData.ticketsSold && (
                            <span className="ml-1 text-green-400">↑</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-3 py-2">
                        <span className="text-sm text-slate-400">Gross Revenue</span>
                        <span className={`text-sm font-semibold ${
                          !otherData || data.grossRevenue >= otherData.grossRevenue
                            ? "text-slate-100"
                            : "text-slate-400"
                        }`}>
                          {formatCurrency(data.grossRevenue)}
                          {otherData && data.grossRevenue > otherData.grossRevenue && (
                            <span className="ml-1 text-green-400">↑</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-3 py-2">
                        <span className="text-sm text-slate-400">Platform Earnings</span>
                        <span className={`text-sm font-semibold ${
                          !otherData || data.platformEarnings >= otherData.platformEarnings
                            ? "text-slate-100"
                            : "text-slate-400"
                        }`}>
                          {formatCurrency(data.platformEarnings)}
                          {otherData && data.platformEarnings > otherData.platformEarnings && (
                            <span className="ml-1 text-green-400">↑</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-3 py-2">
                        <span className="text-sm text-slate-400">Net Revenue</span>
                        <span className={`text-sm font-semibold ${
                          !otherData || data.netRevenue >= otherData.netRevenue
                            ? "text-slate-100"
                            : "text-slate-400"
                        }`}>
                          {formatCurrency(data.netRevenue)}
                          {otherData && data.netRevenue > otherData.netRevenue && (
                            <span className="ml-1 text-green-400">↑</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {comparisonData.length === 0 && (
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 px-6 py-12 text-center text-slate-400">
              Select up to 2 platforms to compare their performance.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
