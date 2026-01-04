"use client";

import { AppShell } from "@/components/app-shell";
import { Plus, Search as SearchIcon } from "lucide-react";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useRole } from "@/context/RoleContext";
import { useAuth } from "@/context/AuthContext";
import { getUserByEmail } from "@/lib/user-management";
import { getAllEvents, type Event, type EventStatus } from "@/lib/events";

// Use shared events data
const mockEvents = getAllEvents();

const statusColors: Record<EventStatus, string> = {
  Upcoming: "bg-green-500/20 text-green-400 border-green-500/30",
  Completed: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  Archived: "bg-slate-600/20 text-slate-500 border-slate-600/30",
};

export default function EventsPage() {
  const { role } = useRole();
  const { currentUser } = useAuth();
  const [statusFilter, setStatusFilter] = useState<EventStatus | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [yearFilter, setYearFilter] = useState<number | "all">("all");

  // Get available years from all events
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    mockEvents.forEach((event) => {
      const year = new Date(event.date).getFullYear();
      years.add(year);
    });
    return Array.from(years).sort((a, b) => b - a); // Descending order
  }, []);

  // Set default year when status changes
  const handleStatusChange = (status: EventStatus | "All") => {
    setStatusFilter(status);
    
    // Default behavior: Upcoming → current year, Completed → latest available year
    const currentYear = new Date().getFullYear();
    if (status === "Upcoming") {
      setYearFilter(currentYear);
    } else if (status === "Completed" && availableYears.length > 0) {
      setYearFilter(availableYears[0]); // Latest year
    } else if (status === "All" || status === "Archived") {
      setYearFilter("all"); // Show all years
    }
  };

  // Get user's allowed venues if Venue Partner
  const userVenueIds = (() => {
    if (role !== "venue" || !currentUser) return null;
    const appUser = getUserByEmail(currentUser.email);
    return appUser?.allowedVenueIds || [];
  })();

  const filteredEvents = mockEvents.filter((event) => {
    // Venue Partner: only show events for assigned venues
    if (role === "venue" && userVenueIds) {
      if (!userVenueIds.includes(event.venueId)) {
        return false;
      }
    }

    const matchesStatus =
      statusFilter === "All" || event.status === statusFilter;
    
    // Year filter
    if (yearFilter !== "all") {
      const eventYear = new Date(event.date).getFullYear();
      if (eventYear !== yearFilter) {
        return false;
      }
    }
    
    const matchesSearch =
      searchQuery === "" ||
      event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <AppShell title="Events">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-100">Events</h1>
          </div>
          <Link
            href="/events/new"
            className="flex items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            <Plus className="h-4 w-4" />
            Add Event
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">Status:</span>
              <div className="flex gap-2">
                {(["All", "Upcoming", "Completed", "Archived"] as const).map(
                  (status) => (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        statusFilter === status
                          ? "border-slate-700 bg-slate-800 text-slate-100"
                          : "border-slate-800/70 bg-slate-900/60 text-slate-400 hover:bg-slate-800/50"
                      }`}
                    >
                      {status}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Year Filter */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">Year:</span>
              <select
                value={yearFilter}
                onChange={(e) => {
                  const value = e.target.value;
                  setYearFilter(value === "all" ? "all" : Number(value));
                }}
                className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              >
                <option value="all">All</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by event or venue"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 py-2 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 sm:w-64"
            />
          </div>
        </div>

        {/* Events Table */}
        <div className="overflow-hidden rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/70">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Event Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Venue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    City
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tickets
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-300">
                      <div>{formatDate(event.date)}</div>
                      <div className="text-xs text-slate-500">{event.time}</div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-100">
                      {event.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.venue}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {event.city}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusColors[event.status]}`}
                      >
                        {event.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="text-sm text-slate-300">
                          {event.ticketsSold.toLocaleString()} /{" "}
                          {event.capacity.toLocaleString()}
                        </div>
                        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full ${
                              event.ticketsPercent > 80
                                ? "bg-green-500"
                                : "bg-blue-500"
                            }`}
                            style={{ width: `${event.ticketsPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/events/${event.id}`}
                        className="inline-block rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-slate-100"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {filteredEvents.length === 0 && (
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 px-6 py-12 text-center text-slate-400">
            No events found matching your filters.
          </div>
        )}
      </div>
    </AppShell>
  );
}

