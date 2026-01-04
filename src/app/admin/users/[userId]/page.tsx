"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/context/AuthContext";
import { useRole } from "@/context/RoleContext";
import { getUserById, type AppUser } from "@/lib/user-management";
import Link from "next/link";
import { ExternalLink, Filter, Search, Calendar, MapPin } from "lucide-react";

type EventStatus = "draft" | "published" | "past";

type EventWithOwnership = {
  id: string;
  name: string;
  date: string;
  city: string;
  venue: string;
  status: EventStatus;
  eventManagerUserId?: string;
  ticketManagerUserId?: string;
};

type RoleFilter = "all" | "event-manager" | "ticket-manager";
type StatusFilter = "all" | "draft" | "published" | "past";

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { currentUser } = useAuth();
  const { role } = useRole();
  const userId = params.userId as string;

  const [user, setUser] = useState<AppUser | null>(null);
  const [events, setEvents] = useState<EventWithOwnership[]>([]);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    // Load user data
    const userData = getUserById(userId);
    if (!userData) {
      router.push("/admin/users");
      return;
    }
    setUser(userData);

    // Load events from localStorage (temporary - in real app, query from database)
    loadEvents();
  }, [userId, router]);

  const loadEvents = () => {
    try {
      // In a real app, this would query events from database
      // For now, we'll use localStorage as temporary storage
      const storedEvents = localStorage.getItem("events");
      if (storedEvents) {
        const parsedEvents = JSON.parse(storedEvents) as EventWithOwnership[];
        setEvents(parsedEvents);
      }
    } catch (error) {
      console.error("Failed to load events:", error);
    }
  };

  // Filter events where user is Event Manager or Ticket Manager
  const userEvents = useMemo(() => {
    if (!user) return [];
    
    return events.filter((event) => {
      const isEventManager = event.eventManagerUserId === user.id;
      const isTicketManager = event.ticketManagerUserId === user.id;
      return isEventManager || isTicketManager;
    });
  }, [events, user]);

  // Calculate counts
  const counts = useMemo(() => {
    const managedEvents = userEvents.filter((e) => e.eventManagerUserId === user?.id).length;
    const ticketingManaged = userEvents.filter((e) => e.ticketManagerUserId === user?.id).length;
    const totalOwned = new Set(userEvents.map((e) => e.id)).size;

    return {
      managedEvents,
      ticketingManaged,
      totalOwned,
    };
  }, [userEvents, user]);

  // Apply filters and search
  const filteredEvents = useMemo(() => {
    let filtered = userEvents.map((event) => {
      const roles: string[] = [];
      if (event.eventManagerUserId === user?.id) roles.push("Event Manager");
      if (event.ticketManagerUserId === user?.id) roles.push("Ticket Manager");
      
      return {
        ...event,
        roles,
      };
    });

    // Role filter
    if (roleFilter === "event-manager") {
      filtered = filtered.filter((e) => e.roles.includes("Event Manager"));
    } else if (roleFilter === "ticket-manager") {
      filtered = filtered.filter((e) => e.roles.includes("Ticket Manager"));
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((e) => e.status === statusFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.name.toLowerCase().includes(query) ||
          e.venue.toLowerCase().includes(query) ||
          e.city.toLowerCase().includes(query)
      );
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });

    return filtered;
  }, [userEvents, user, roleFilter, statusFilter, searchQuery]);

  // Check permissions
  const canView = useMemo(() => {
    if (!currentUser || !user) return false;
    // User can view their own profile, admin can view any profile
    return currentUser.email === user.email || role === "manager";
  }, [currentUser, user, role]);

  if (!user) {
    return (
      <AppShell title="User Profile">
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-slate-400">Loading...</p>
        </div>
      </AppShell>
    );
  }

  if (!canView) {
    return (
      <AppShell title="Access Denied">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">Access Denied</h2>
            <p className="mb-6 text-sm text-slate-400">
              You do not have permission to view this profile.
            </p>
            <Link
              href="/admin/users"
              className="inline-flex items-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Go back
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={`${user.name} - Profile`}>
      <div className="space-y-6">
        {/* User Info */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-100">{user.name}</h1>
              <p className="mt-1 text-sm text-slate-400">{user.email}</p>
            </div>
            <Link
              href="/admin/users"
              className="text-sm text-slate-400 hover:text-slate-200"
            >
              ← Back to Users
            </Link>
          </div>
        </div>

        {/* Ownership Section */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <h2 className="mb-6 text-lg font-semibold text-slate-100">Ownership</h2>

          {/* Counters */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
              <p className="text-sm text-slate-400">Managed Events</p>
              <p className="mt-1 text-2xl font-semibold text-slate-100">{counts.managedEvents}</p>
              <p className="mt-1 text-xs text-slate-500">Events where user is Event Manager</p>
            </div>
            <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
              <p className="text-sm text-slate-400">Ticketing Managed</p>
              <p className="mt-1 text-2xl font-semibold text-slate-100">{counts.ticketingManaged}</p>
              <p className="mt-1 text-xs text-slate-500">Events where user is Ticket Manager</p>
            </div>
            <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
              <p className="text-sm text-slate-400">Total Owned Events</p>
              <p className="mt-1 text-2xl font-semibold text-slate-100">{counts.totalOwned}</p>
              <p className="mt-1 text-xs text-slate-500">Unique events across both roles</p>
            </div>
          </div>

          {/* Filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Role Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                  className="rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                >
                  <option value="all">All Roles</option>
                  <option value="event-manager">Event Manager</option>
                  <option value="ticket-manager">Ticket Manager</option>
                </select>
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              >
                <option value="all">All Status</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="past">Past</option>
              </select>

              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, venues, cities..."
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 pl-10 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                />
              </div>
            </div>
          </div>

          {/* Events List */}
          {filteredEvents.length === 0 ? (
            <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-8 text-center">
              <p className="text-slate-400">
                {userEvents.length === 0
                  ? "No events found for this user."
                  : "No events match the current filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEvents.map((event) => (
                <div
                  key={event.id}
                  className="group rounded-lg border border-slate-800/70 bg-slate-950/50 p-4 transition hover:border-slate-700 hover:bg-slate-900/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Link
                          href={`/events/${event.id}`}
                          className="text-base font-semibold text-slate-100 hover:text-blue-400 transition"
                        >
                          {event.name}
                        </Link>
                        {/* Role Badges */}
                        <div className="flex gap-2">
                          {event.roles.map((role) => (
                            <span
                              key={role}
                              className="inline-flex items-center rounded-full bg-blue-500/20 px-2 py-0.5 text-xs font-medium text-blue-400"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            event.status === "published"
                              ? "bg-green-500/20 text-green-400"
                              : event.status === "draft"
                              ? "bg-yellow-500/20 text-yellow-400"
                              : "bg-slate-500/20 text-slate-400"
                          }`}
                        >
                          {event.status === "published"
                            ? "Published"
                            : event.status === "draft"
                            ? "Draft"
                            : "Past"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(event.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4" />
                          <span>
                            {event.city} / {event.venue}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/events/${event.id}`}
                      className="ml-4 flex items-center gap-1.5 rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

