"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Share2,
} from "lucide-react";
import { useState } from "react";

// Mock event data
const mockEvent = {
  id: "1",
  name: "Summer Music Festival",
  date: "2024-07-15",
};

// Mock notes
const mockNotes = [
  "Artist requested early settlement.",
  "Venue cost paid on site.",
];

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function EventClosingPage({
  params,
}: {
  params: { id: string };
}) {
  const [notes, setNotes] = useState("");

  return (
    <AppShell title="Event Closing">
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
          <h1 className="text-2xl font-semibold text-slate-100">
            Event Closing
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {mockEvent.name} • {formatDate(mockEvent.date)}
          </p>
        </div>

        {/* Event Summary Card */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Event Summary
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Capacity
              </p>
              <p className="text-xl font-semibold text-slate-100">5,000</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Tickets Sold
              </p>
              <p className="text-xl font-semibold text-slate-100">4,200</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Final Attendance
              </p>
              <p className="text-xl font-semibold text-slate-100">3,950</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Gross Revenue
              </p>
              <p className="text-xl font-semibold text-slate-100">$320,000</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Platforms
              </p>
              <p className="text-sm text-slate-300">
                Eventix, Xceed, Door Sales
              </p>
            </div>
          </div>
        </div>

        {/* Financial Breakdown */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Ticket Revenue (Gross) */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <h3 className="mb-4 text-base font-semibold text-slate-100">
              Ticket Revenue (Gross)
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">Online Tickets</span>
                <span className="text-sm font-medium text-slate-100">
                  $280,000
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">Door Tickets</span>
                <span className="text-sm font-medium text-slate-100">
                  $40,000
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-800/40 px-3 py-2.5">
                <span className="text-sm font-semibold text-slate-100">
                  TOTAL GROSS TICKET REVENUE
                </span>
                <span className="text-sm font-bold text-slate-100">
                  $320,000
                </span>
              </div>
            </div>
          </div>

          {/* Fees & Commissions */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <h3 className="mb-4 text-base font-semibold text-slate-100">
              Fees & Commissions
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">
                  Platform Commissions
                </span>
                <span className="text-sm font-medium text-slate-100">
                  $18,000
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">
                  Card / Payment Fees
                </span>
                <span className="text-sm font-medium text-slate-100">
                  $2,500
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">Other Ticket Fees</span>
                <span className="text-sm font-medium text-slate-100">
                  $1,500
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2.5">
                <span className="text-sm font-semibold text-amber-400">
                  TOTAL FEES
                </span>
                <span className="text-sm font-bold text-amber-400">
                  $22,000
                </span>
              </div>
            </div>
          </div>

          {/* Net Ticket Income */}
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <h3 className="mb-4 text-base font-semibold text-slate-100">
              Net Ticket Income
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">
                  Gross Ticket Revenue
                </span>
                <span className="text-sm font-medium text-slate-100">
                  $320,000
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                <span className="text-sm text-slate-300">Minus Fees</span>
                <span className="text-sm font-medium text-slate-400">
                  -$22,000
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-green-500/10 px-3 py-2.5">
                <span className="text-sm font-semibold text-green-400">
                  NET TICKET INCOME
                </span>
                <span className="text-sm font-bold text-green-400">
                  $298,000
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800/50 pt-3">
                <span className="text-sm text-slate-300">To Generic Music</span>
                <span className="text-sm font-medium text-slate-100">
                  $180,000
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">To Partner / Venue</span>
                <span className="text-sm font-medium text-slate-100">
                  $118,000
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Export Section */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">
            Export Reports
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <Share2 className="h-4 w-4" />
              Share Report
            </button>
          </div>
        </div>

        {/* Notes & Comments */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">
            Notes & Comments
          </h2>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="closing-notes"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Add Note
              </label>
              <textarea
                id="closing-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                placeholder="Add notes about the event closing..."
              />
            </div>

            <div>
              <p className="mb-3 text-sm font-medium text-slate-300">
                Previous Notes
              </p>
              <ul className="space-y-2">
                {mockNotes.map((note, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-slate-800/70 bg-slate-900/80 px-3 py-2 text-sm text-slate-300"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

