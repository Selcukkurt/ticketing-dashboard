"use client";

import { use, useState, useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { useRole } from "@/context/RoleContext";
import { findPlatformById } from "@/lib/platforms";
import { getEventsByPlatformAndYear, TAX_RATE, type PlatformEvent, mockEvents } from "@/lib/mock-events";
import { Calendar, Ticket, DollarSign, TrendingUp, Percent, BarChart3 } from "lucide-react";

export default function PlatformDetailPage({
  params,
}: {
  params: Promise<{ platformId: string }>;
}) {
  const { role } = useRole();
  const resolvedParams = use(params);
  // Safe param extraction with fallback
  const pid = resolvedParams?.platformId?.trim()?.toLowerCase() || "";
  const platform = pid ? findPlatformById(pid) : null;
  const [selectedYear, setSelectedYear] = useState<number | "all">(2024);
  const [activeTab, setActiveTab] = useState<"ticket-sales" | "financials">("ticket-sales");

  // Early return if platform not found
  if (!pid || !platform) {
    return (
      <AppShell title="Platform Not Found">
        <div className="p-8 text-center">
          <p className="text-slate-400">Platform not found.</p>
          <Link href="/contracts" className="mt-4 inline-block text-blue-400 hover:text-blue-300">
            ← Back to Ticket Platforms
          </Link>
        </div>
      </AppShell>
    );
  }

  // Get events for this platform and year (or all years)
  const events = useMemo(() => {
    if (!platform) return [];
    if (selectedYear === "all") {
      // Return all events for this platform across all years
      return mockEvents.filter((event) => event.platformId === platform.id);
    }
    return getEventsByPlatformAndYear(platform.id, selectedYear);
  }, [platform, selectedYear]);

  // Calculate detailed fee breakdown
  const feeBreakdown = useMemo(() => {
    if (!platform || events.length === 0) {
      return {
        commission: 0,
        cardFee: 0,
        serviceFee: 0,
        totalPlatformEarnings: 0,
      };
    }

    const commission = events.reduce(
      (sum, event) => sum + event.grossRevenue * (platform.commissionRate / 100),
      0
    );
    const cardFee = events.reduce(
      (sum, event) => sum + event.grossRevenue * (platform.cardPaymentFee / 100),
      0
    );
    const serviceFee = platform.serviceFeeRate
      ? events.reduce(
          (sum, event) => sum + event.grossRevenue * (platform.serviceFeeRate! / 100),
          0
        )
      : 0;

    return {
      commission,
      cardFee,
      serviceFee,
      totalPlatformEarnings: commission + cardFee + serviceFee,
    };
  }, [platform, events]);

  // Calculate Ticket Sales KPIs
  const ticketSalesKPIs = useMemo(() => {
    if (!platform || events.length === 0) {
      return {
        totalEvents: 0,
        totalTicketsSold: 0,
        avgTicketPrice: 0,
        grossRevenue: 0,
      };
    }

    const totalEvents = events.length;
    const totalTicketsSold = events.reduce((sum, e) => sum + e.ticketsSold, 0);
    const grossRevenue = events.reduce((sum, e) => sum + e.grossRevenue, 0);
    const avgTicketPrice = totalTicketsSold > 0 ? grossRevenue / totalTicketsSold : 0;

    return {
      totalEvents,
      totalTicketsSold,
      avgTicketPrice,
      grossRevenue,
    };
  }, [platform, events]);

  // Calculate Financials KPIs
  const financialsKPIs = useMemo(() => {
    if (!platform || events.length === 0) {
      return {
        grossRevenue: 0,
        platformEarnings: 0,
        taxesPaid: 0,
        netRevenue: 0,
      };
    }

    const grossRevenue = events.reduce((sum, e) => sum + e.grossRevenue, 0);
    const platformEarnings = feeBreakdown.totalPlatformEarnings;
    const taxesPaid = events.reduce((sum, e) => sum + e.grossRevenue * TAX_RATE, 0);
    const netRevenue = grossRevenue - platformEarnings - taxesPaid;

    return {
      grossRevenue,
      platformEarnings,
      taxesPaid,
      netRevenue,
    };
  }, [platform, events, feeBreakdown]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Calculate event breakdown for Ticket Sales tab
  const eventsForTicketSales = useMemo(() => {
    if (!platform) return [];
    return events.map((event) => {
      const avgPrice = event.ticketsSold > 0 ? event.grossRevenue / event.ticketsSold : 0;
      return {
        ...event,
        avgPrice,
      };
    });
  }, [platform, events]);

  // Calculate event breakdown for Financials tab
  const eventsForFinancials = useMemo(() => {
    if (!platform) return [];
    return events.map((event) => {
      const commission = event.grossRevenue * (platform.commissionRate / 100);
      const cardFee = event.grossRevenue * (platform.cardPaymentFee / 100);
      const serviceFee = platform.serviceFeeRate
        ? event.grossRevenue * (platform.serviceFeeRate / 100)
        : 0;
      const totalPlatformEarnings = commission + cardFee + serviceFee;
      const taxes = event.grossRevenue * TAX_RATE;
      const net = event.grossRevenue - totalPlatformEarnings - taxes;

      return {
        ...event,
        commission,
        cardFee,
        serviceFee,
        totalPlatformEarnings,
        taxes,
        net,
      };
    });
  }, [platform, events]);

  // Top events by tickets (for Ticket Sales tab)
  const topEventsByTickets = useMemo(() => {
    return [...events]
      .sort((a, b) => b.ticketsSold - a.ticketsSold)
      .slice(0, 3);
  }, [events]);

  // Calculate totals for Financial Breakdown table
  const financialTotals = useMemo(() => {
    if (eventsForFinancials.length === 0) {
      return {
        totalGross: 0,
        totalCommission: 0,
        totalCardFee: 0,
        totalServiceFee: 0,
        totalPlatform: 0,
        totalTaxes: 0,
        totalNet: 0,
      };
    }

    return eventsForFinancials.reduce(
      (acc, event) => ({
        totalGross: acc.totalGross + event.grossRevenue,
        totalCommission: acc.totalCommission + event.commission,
        totalCardFee: acc.totalCardFee + event.cardFee,
        totalServiceFee: acc.totalServiceFee + event.serviceFee,
        totalPlatform: acc.totalPlatform + event.totalPlatformEarnings,
        totalTaxes: acc.totalTaxes + event.taxes,
        totalNet: acc.totalNet + event.net,
      }),
      {
        totalGross: 0,
        totalCommission: 0,
        totalCardFee: 0,
        totalServiceFee: 0,
        totalPlatform: 0,
        totalTaxes: 0,
        totalNet: 0,
      }
    );
  }, [eventsForFinancials]);

  // Access control: only manager and ops
  if (role !== "manager" && role !== "ops") {
    return (
      <AppShell title="Platform Details">
        <div className="flex min-h-[60vh] items-center justify-center px-4">
          <div className="max-w-md rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">Access denied</h2>
            <p className="mb-4 text-sm text-slate-400">You do not have permission to view this page.</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!platform) {
    return (
      <AppShell title="Platform Not Found">
        <div className="flex min-h-[60vh] items-center justify-center px-4">
          <div className="max-w-md rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">Platform not found</h2>
            <p className="mb-4 text-sm text-slate-400">The requested platform could not be found.</p>
            <Link
              href="/contracts"
              className="inline-flex items-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Back to Ticket Platforms
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={`${platform.platform} � Platform Details`}>
      <div className="mx-auto w-full max-w-6xl space-y-6 px-2 sm:px-4">
        {/* Header with Year Filter */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-100">{platform.platform}</h1>
            <p className="mt-1 text-sm text-slate-400">Platform performance and event breakdown</p>
          </div>
          <div className="flex items-center gap-3">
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
            <Link
              href="/contracts"
              className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Back to Ticket Platforms
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800/70">
          <button
            onClick={() => setActiveTab("ticket-sales")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "ticket-sales"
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
        {activeTab === "ticket-sales" ? (
          <>
            {/* Ticket Sales KPI Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Total Events</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{ticketSalesKPIs.totalEvents}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Calendar className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Tickets Sold</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{ticketSalesKPIs.totalTicketsSold.toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Ticket className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Avg Ticket Price</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{formatCurrency(ticketSalesKPIs.avgTicketPrice)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <DollarSign className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{formatCurrency(ticketSalesKPIs.grossRevenue)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <TrendingUp className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Top Events by Tickets */}
            {topEventsByTickets.length > 0 && (
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Top Events by Tickets</h3>
                <div className="space-y-2">
                  {topEventsByTickets.map((event, idx) => (
                    <div key={event.id} className="flex items-center justify-between rounded-lg bg-slate-800/30 px-3 py-2">
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-700 text-xs font-medium text-slate-300">
                          {idx + 1}
                        </span>
                        <span className="text-sm text-slate-200">{event.name}</span>
                      </div>
                      <span className="text-sm font-medium text-slate-300">{event.ticketsSold.toLocaleString()} tickets</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ticket Sales Table */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
              <div className="border-b border-slate-800/70 px-6 py-4">
                <h2 className="text-lg font-semibold text-slate-100">
                  Events ({selectedYear === "all" ? "All Years" : selectedYear})
                </h2>
              </div>
              {eventsForTicketSales.length === 0 ? (
                <div className="px-6 py-12 text-center text-slate-400">
                  No events for this platform{selectedYear === "all" ? "" : ` in ${selectedYear}`}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-800/70">
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Event</th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">City / Venue</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Tickets</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Avg Price</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {eventsForTicketSales.map((event) => (
                        <tr key={event.id} className="transition hover:bg-slate-800/30">
                          <td className="px-6 py-4 text-sm font-medium text-slate-100">{event.name}</td>
                          <td className="px-6 py-4 text-sm text-slate-300">{formatDate(event.date)}</td>
                          <td className="px-6 py-4 text-sm text-slate-300">
                            {event.city} / {event.venue}
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{event.ticketsSold.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.avgPrice)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.grossRevenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Financials KPI Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{formatCurrency(financialsKPIs.grossRevenue)}</p>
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
                    <p className="mt-2 text-2xl font-bold text-slate-300">{formatCurrency(financialsKPIs.platformEarnings)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Percent className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Taxes Paid</p>
                    <p className="mt-2 text-2xl font-bold text-slate-300">{formatCurrency(financialsKPIs.taxesPaid)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <DollarSign className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Net Revenue</p>
                    <p className="mt-2 text-2xl font-bold text-green-400">{formatCurrency(financialsKPIs.netRevenue)}</p>
                    <p className="mt-1 text-xs text-slate-400">After fees & taxes</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <TrendingUp className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Fee Breakdown Card */}
            {financialsKPIs.grossRevenue > 0 && (
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
                <h3 className="mb-4 text-lg font-semibold text-slate-100">Platform Earnings Breakdown</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-200">Commission</p>
                      <p className="text-xs text-slate-400">Rate: {platform.commissionRate}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-100">{formatCurrency(feeBreakdown.commission)}</p>
                      <p className="text-xs text-slate-400">
                        {financialsKPIs.grossRevenue > 0
                          ? ((feeBreakdown.commission / financialsKPIs.grossRevenue) * 100).toFixed(1)
                          : "0.0"}
                        % of gross
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-200">Card/Payment Fee</p>
                      <p className="text-xs text-slate-400">Rate: {platform.cardPaymentFee}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-100">{formatCurrency(feeBreakdown.cardFee)}</p>
                      <p className="text-xs text-slate-400">
                        {financialsKPIs.grossRevenue > 0
                          ? ((feeBreakdown.cardFee / financialsKPIs.grossRevenue) * 100).toFixed(1)
                          : "0.0"}
                        % of gross
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-slate-800/30 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-200">Service Fee</p>
                      <p className="text-xs text-slate-400">
                        {platform.serviceFeeRate ? `Rate: ${platform.serviceFeeRate}%` : "Optional (not applied)"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-100">{formatCurrency(feeBreakdown.serviceFee)}</p>
                      <p className="text-xs text-slate-400">
                        {financialsKPIs.grossRevenue > 0 && feeBreakdown.serviceFee > 0
                          ? ((feeBreakdown.serviceFee / financialsKPIs.grossRevenue) * 100).toFixed(1)
                          : "0.0"}
                        % of gross
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/70 pt-4">
                    <p className="text-base font-semibold text-slate-100">Total Platform Earnings</p>
                    <p className="text-lg font-bold text-slate-100">{formatCurrency(feeBreakdown.totalPlatformEarnings)}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Financials Table */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
              <div className="border-b border-slate-800/70 px-6 py-4">
                <h2 className="text-lg font-semibold text-slate-100">
                  Financial Breakdown ({selectedYear === "all" ? "All Years" : selectedYear})
                </h2>
              </div>
              {eventsForFinancials.length === 0 ? (
                <div className="px-6 py-12 text-center text-slate-400">
                  No events for this platform{selectedYear === "all" ? "" : ` in ${selectedYear}`}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-800/70">
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Event</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Gross</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Commission</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Card Fee</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Service Fee</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Total Platform</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Taxes</th>
                        <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {eventsForFinancials.map((event) => (
                        <tr key={event.id} className="transition hover:bg-slate-800/30">
                          <td className="px-6 py-4 text-sm font-medium text-slate-100">{event.name}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.grossRevenue)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.commission)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.cardFee)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.serviceFee)}</td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-slate-200">{formatCurrency(event.totalPlatformEarnings)}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(event.taxes)}</td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-slate-100">{formatCurrency(event.net)}</td>
                        </tr>
                      ))}
                      {eventsForFinancials.length > 0 && (
                        <tr className="border-t-2 border-slate-700 bg-slate-800/40">
                          <td className="px-6 py-4 text-sm font-semibold text-slate-100">TOTAL</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalGross)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalCommission)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalCardFee)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalServiceFee)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-200">{formatCurrency(financialTotals.totalPlatform)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalTaxes)}</td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(financialTotals.totalNet)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
