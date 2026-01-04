"use client";

import { AppShell } from "@/components/app-shell";
import { ArrowLeft, Calendar, Ticket, DollarSign, TrendingUp } from "lucide-react";
import { useRole } from "@/context/RoleContext";
import Link from "next/link";

type PlatformEvent = {
  id: number;
  name: string;
  date: string;
  city: string;
  ticketsSold: number;
  grossRevenue: number;
  tax: number;
};

type PlatformData = {
  name: string;
  commissionRate: number;
  cardFeeRate: number;
  events: PlatformEvent[];
};

// Mock data for each platform
const PLATFORM_MOCK: Record<string, PlatformData> = {
  eventix: {
    name: "Eventix",
    commissionRate: 0.065,
    cardFeeRate: 0.029,
    events: [
      {
        id: 1,
        name: "Summer Music Festival",
        date: "Jul 15, 2024",
        city: "New York",
        ticketsSold: 3000,
        grossRevenue: 210000,
        tax: 8000,
      },
      {
        id: 2,
        name: "Tech Conference 2024",
        date: "Jun 20, 2024",
        city: "Istanbul",
        ticketsSold: 750,
        grossRevenue: 60000,
        tax: 2500,
      },
      {
        id: 3,
        name: "Food & Wine Festival",
        date: "Sep 12, 2024",
        city: "Istanbul",
        ticketsSold: 1100,
        grossRevenue: 77000,
        tax: 3200,
      },
      {
        id: 4,
        name: "Beach Party",
        date: "Aug 5, 2024",
        city: "Bodrum",
        ticketsSold: 800,
        grossRevenue: 56000,
        tax: 2200,
      },
    ],
  },
  xceed: {
    name: "Xceed",
    commissionRate: 0.08,
    cardFeeRate: 0.032,
    events: [
      {
        id: 1,
        name: "Summer Music Festival",
        date: "Jul 15, 2024",
        city: "New York",
        ticketsSold: 1200,
        grossRevenue: 84000,
        tax: 3200,
      },
      {
        id: 2,
        name: "Jazz Night",
        date: "May 10, 2024",
        city: "Lisbon",
        ticketsSold: 300,
        grossRevenue: 21000,
        tax: 900,
      },
    ],
  },
  "resident-advisor": {
    name: "Resident Advisor",
    commissionRate: 0.07,
    cardFeeRate: 0.025,
    events: [
      {
        id: 1,
        name: "Art Exhibition Opening",
        date: "Apr 15, 2024",
        city: "London",
        ticketsSold: 480,
        grossRevenue: 33600,
        tax: 1200,
      },
    ],
  },
};

export default function PlatformDetailPage({
  params,
}: {
  params: { platformId: string };
}) {
  const { role } = useRole();

  // Access control: Manager and Operations can view platform details
  if (role !== "manager" && role !== "ops") {
    return (
      <AppShell title="Platform Details">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">
              Access Denied
            </h2>
            <p className="mb-6 text-sm text-slate-400">
              You do not have permission to view this page.
            </p>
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

  const platformData = PLATFORM_MOCK[params.platformId];

  if (!platformData) {
    return (
      <AppShell title="Platform Not Found">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">
              Platform Not Found
            </h2>
            <p className="mb-6 text-sm text-slate-400">
              The requested platform could not be found.
            </p>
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

  // Calculate per-event breakdowns
  const eventsWithBreakdown = platformData.events.map((event) => {
    const platformCommission = event.grossRevenue * platformData.commissionRate;
    const cardFee = event.grossRevenue * platformData.cardFeeRate;
    const netIncome = event.grossRevenue - platformCommission - cardFee - event.tax;
    return {
      ...event,
      platformCommission,
      cardFee,
      netIncome,
    };
  });

  // Calculate summary totals
  const totalEvents = platformData.events.length;
  const totalTicketsSold = platformData.events.reduce(
    (sum, e) => sum + e.ticketsSold,
    0
  );
  const totalGrossRevenue = platformData.events.reduce(
    (sum, e) => sum + e.grossRevenue,
    0
  );
  const totalPlatformCommission = eventsWithBreakdown.reduce(
    (sum, e) => sum + e.platformCommission,
    0
  );
  const totalCardFees = eventsWithBreakdown.reduce(
    (sum, e) => sum + e.cardFee,
    0
  );
  const totalTax = platformData.events.reduce((sum, e) => sum + e.tax, 0);
  const totalNetIncome = eventsWithBreakdown.reduce(
    (sum, e) => sum + e.netIncome,
    0
  );

  return (
    <AppShell title="Platform Details">
      <div className="space-y-6">
        {/* Breadcrumb */}
        <Link
          href="/contracts"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Ticket Platforms
        </Link>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            {platformData.name}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Ticket performance and revenue breakdown.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Total Events
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  {totalEvents}
                </p>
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
                  Tickets Sold
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  {totalTicketsSold.toLocaleString()}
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
                  Gross Revenue
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  ${totalGrossRevenue.toLocaleString()}
                </p>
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
                  Net Income
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-100">
                  ${totalNetIncome.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-3">
                <TrendingUp className="h-6 w-6 text-slate-300" />
              </div>
            </div>
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Revenue Breakdown
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm text-slate-400">Gross Ticket Revenue</p>
              <p className="text-xl font-semibold text-slate-100">
                ${totalGrossRevenue.toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-400">Platform Commissions</p>
              <p className="text-xl font-semibold text-slate-300">
                ${totalPlatformCommission.toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-400">Card / Payment Fees</p>
              <p className="text-xl font-semibold text-slate-300">
                ${totalCardFees.toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-400">Taxes</p>
              <p className="text-xl font-semibold text-slate-300">
                ${totalTax.toLocaleString()}
              </p>
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <div className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3">
                <p className="text-sm text-slate-400">Net Income</p>
                <p className="mt-1 text-2xl font-bold text-green-400">
                  ${totalNetIncome.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Events Table */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="border-b border-slate-800/70 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">
              Events on This Platform
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Event
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    City
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tickets Sold
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Gross Revenue
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Platform Commission
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Card Fee
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tax
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Net Income
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {eventsWithBreakdown.map((event) => (
                  <tr
                    key={event.id}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {event.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.date}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.city}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-slate-300">
                      {event.ticketsSold.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-slate-300">
                      ${event.grossRevenue.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-slate-300">
                      ${Math.round(event.platformCommission).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-slate-300">
                      ${Math.round(event.cardFee).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-slate-300">
                      ${event.tax.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-medium text-slate-100">
                      ${Math.round(event.netIncome).toLocaleString()}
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

