"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

// Mock event data
const mockEvent = {
  id: "1",
  name: "Summer Music Festival",
  date: "2024-07-15",
};

// Mock previous entries
const mockPreviousEntries = [
  {
    id: "1",
    date: "2024-06-10",
    eventix: 150,
    xceed: 45,
    doorCash: 20,
    doorCard: 15,
    notes: "Strong weekend sales",
  },
  {
    id: "2",
    date: "2024-06-09",
    eventix: 120,
    xceed: 38,
    doorCash: 18,
    doorCard: 12,
    notes: "Regular day",
  },
  {
    id: "3",
    date: "2024-06-08",
    eventix: 180,
    xceed: 52,
    doorCash: 25,
    doorCard: 20,
    notes: "Marketing campaign started",
  },
  {
    id: "4",
    date: "2024-06-07",
    eventix: 95,
    xceed: 30,
    doorCash: 12,
    doorCard: 10,
    notes: "",
  },
  {
    id: "5",
    date: "2024-06-06",
    eventix: 110,
    xceed: 35,
    doorCash: 15,
    doorCard: 12,
    notes: "Early week sales",
  },
];

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function DailySalesLoggingPage({
  params,
}: {
  params: { id: string };
}) {
  const [formData, setFormData] = useState({
    eventix: "",
    xceed: "",
    doorCash: "",
    doorCard: "",
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Mock submission
    setShowConfirmation(true);
    setTimeout(() => {
      setShowConfirmation(false);
      setFormData({
        eventix: "",
        xceed: "",
        doorCash: "",
        doorCard: "",
        notes: "",
        date: new Date().toISOString().split("T")[0],
      });
    }, 3000);
  };

  const calculateTotal = (entry: typeof mockPreviousEntries[0]) => {
    return entry.eventix + entry.xceed + entry.doorCash + entry.doorCard;
  };

  return (
    <AppShell title="Daily Sales Logging">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href={`/events/${params.id}`}
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Event Details
            </Link>
            <h1 className="text-2xl font-semibold text-slate-100">
              Daily Sales Logging
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {mockEvent.name} • {formatDate(mockEvent.date)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Linked to Event Details / Analytics / Closing
            </p>
          </div>
        </div>

        {/* Daily Sales Form */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">
            Enter Daily Sales
          </h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="date"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Date
                </label>
                <input
                  type="date"
                  id="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="eventix"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Eventix Sales
                </label>
                <input
                  type="number"
                  id="eventix"
                  value={formData.eventix}
                  onChange={(e) =>
                    setFormData({ ...formData, eventix: e.target.value })
                  }
                  min="0"
                  step="1"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                />
              </div>

              <div>
                <label
                  htmlFor="xceed"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Xceed Sales
                </label>
                <input
                  type="number"
                  id="xceed"
                  value={formData.xceed}
                  onChange={(e) =>
                    setFormData({ ...formData, xceed: e.target.value })
                  }
                  min="0"
                  step="1"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                />
              </div>

              <div>
                <label
                  htmlFor="doorCash"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Door Sales — Cash
                </label>
                <input
                  type="number"
                  id="doorCash"
                  value={formData.doorCash}
                  onChange={(e) =>
                    setFormData({ ...formData, doorCash: e.target.value })
                  }
                  min="0"
                  step="1"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                />
              </div>

              <div>
                <label
                  htmlFor="doorCard"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Door Sales — Card
                </label>
                <input
                  type="number"
                  id="doorCard"
                  value={formData.doorCard}
                  onChange={(e) =>
                    setFormData({ ...formData, doorCard: e.target.value })
                  }
                  min="0"
                  step="1"
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="notes"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Notes
              </label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                placeholder="Add any notes about today's sales..."
              />
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                className="rounded-lg border border-slate-800/70 bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                Submit Daily Log
              </button>
              {showConfirmation && (
                <span className="text-sm text-green-400">
                  Daily sales log submitted (mock).
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Previous Entries Table */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="border-b border-slate-800/70 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">
              Previous Entries
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Eventix
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Xceed
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Door
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {mockPreviousEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-300">
                      {formatDate(entry.date)}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {entry.eventix}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {entry.xceed}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {entry.doorCash + entry.doorCard} ({entry.doorCash} cash,{" "}
                      {entry.doorCard} card)
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {calculateTotal(entry)}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {entry.notes || "—"}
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

