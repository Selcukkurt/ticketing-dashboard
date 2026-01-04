"use client";

import { use, useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ArrowLeft, CalendarRange, MapPin, Ticket, DollarSign, Percent, TrendingUp, Users, Clock, Target, FileText, Edit2, Trash2, Save, X, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { EventTimelineChart } from "@/components/EventTimelineChart";
import { useRole } from "@/context/RoleContext";
import { useAuth } from "@/context/AuthContext";
import { getUserByEmail } from "@/lib/user-management";
import { findEventById } from "@/lib/events";
import { getEventPlatformSales } from "@/lib/event-platform-sales";
import { platforms } from "@/lib/platforms";
import type { EventStatus } from "@/lib/events";
import {
  type EventTicketing,
  type TicketCategory,
  type TicketRelease,
  type TicketCategoryType,
  type ReleaseTransitionLogic,
  RELEASE_ORDER,
  DEFAULT_CATEGORIES,
  getEventTicketing,
  saveEventTicketing,
  initializeEventTicketing,
  createTicketCategory,
} from "@/lib/ticketing";

const statusStyles: Record<EventStatus, string> = {
  Upcoming: "bg-green-500/20 text-green-400 border-green-500/30",
  Completed: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  Archived: "bg-slate-600/20 text-slate-500 border-slate-600/30",
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

// Types for Daily Entry
export type DailyEntry = {
  id: string;
  date: string;
  platformId: string;
  ticketsSold: number;
  gross?: number;
};

// Types for Targets
type EventTargets = {
  dailyTarget?: number;
  weeklyTarget?: number;
  totalTarget?: number;
};

// Types for Closeout
type EventCloseout = {
  doorSalesCard?: number;
  doorSalesCash?: number;
  guestListCount?: number;
  totalEntries?: number;
  notes?: string;
};

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  // Safe param extraction with fallback
  const eventId = resolvedParams?.id?.trim() || "";
  const { role } = useRole();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "daily-sales" | "sales-targets" | "guest-management" | "closeout">("overview");

  // Get event data using normalized lookup (with safety check)
  const eventDetail = eventId ? findEventById(eventId) : null;
  
  // Early return if invalid event ID
  if (!eventId) {
    return (
      <AppShell title="Invalid Event">
        <div className="p-8 text-center">
          <p className="text-slate-400">Invalid event ID provided.</p>
          <Link href="/events" className="mt-4 inline-block text-blue-400 hover:text-blue-300">
            ← Back to Events
          </Link>
        </div>
      </AppShell>
    );
  }

  // Access control for Venue Partner
  if (role === "venue" && currentUser) {
    const appUser = getUserByEmail(currentUser.email);
    if (appUser && eventDetail) {
      const allowedVenueIds = appUser.allowedVenueIds || [];
      if (!allowedVenueIds.includes(eventDetail.venueId)) {
        return (
          <AppShell title="Access Denied">
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
                <h2 className="mb-2 text-xl font-semibold text-slate-100">Access Denied</h2>
                <p className="mb-6 text-sm text-slate-400">You do not have permission to view this event.</p>
                <Link
                  href="/events"
                  className="inline-flex items-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
                >
                  Go back to Events
                </Link>
              </div>
            </div>
          </AppShell>
        );
      }
    }
  }

  if (!eventDetail) {
    return (
      <AppShell title="Event Not Found">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-100">Event Not Found</h2>
            <p className="mb-6 text-sm text-slate-400">The event you're looking for doesn't exist.</p>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  // Get platform sales for this event
  const platformSales = useMemo(() => {
    if (!eventDetail) return [];
    return getEventPlatformSales(eventId, "all");
  }, [eventId, eventDetail]);

  // Daily Entry State (moved before todaySales calculation)
  const [dailyEntries, setDailyEntries] = useState<DailyEntry[]>([]);
  const [editingEntry, setEditingEntry] = useState<DailyEntry | null>(null);
  const [entryForm, setEntryForm] = useState({ date: "", platformId: "", ticketsSold: "", gross: "" });

  // Targets State (moved before targetStatus calculation)
  const [targets, setTargets] = useState<EventTargets>({});

  // Ticketing State (moved before activePeriod calculation)
  const [ticketing, setTicketing] = useState<EventTicketing | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [newCategoryType, setNewCategoryType] = useState<TicketCategoryType | "">("");

  // Load ticketing from localStorage
  useEffect(() => {
    const existing = getEventTicketing(eventId);
    if (existing) {
      setTicketing(existing);
      // Expand first category by default
      if (existing.categories.length > 0) {
        setExpandedCategories(new Set([existing.categories[0].id]));
      }
    } else {
      const initialized = initializeEventTicketing(eventId);
      setTicketing(initialized);
      if (initialized.categories.length > 0) {
        setExpandedCategories(new Set([initialized.categories[0].id]));
      }
    }
  }, [eventId]);

  // Load daily entries from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`event_daily_entries_${eventId}`);
    if (stored) {
      setDailyEntries(JSON.parse(stored));
    }
  }, [eventId]);

  // Load targets from localStorage
  useEffect(() => {
    if (typeof window === "undefined" || !eventId) return;
    try {
      const stored = localStorage.getItem(`event_targets_${eventId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === "object") {
          setTargets(parsed);
        }
      }
    } catch (error) {
      console.warn("Error loading targets from localStorage:", error);
    }
  }, [eventId]);

  // Calculate today's sales from daily entries
  const todaySales = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const todayEntries = dailyEntries.filter(e => e.date === today);
    const ticketsSoldToday = todayEntries.reduce((sum, e) => sum + e.ticketsSold, 0);
    const revenueToday = todayEntries.reduce((sum, e) => sum + (e.gross || 0), 0);
    return { ticketsSoldToday, revenueToday };
  }, [dailyEntries]);

  // Calculate KPIs from platform sales
  const kpis = useMemo(() => {
    const ticketsSold = platformSales.reduce((sum, s) => sum + s.ticketsSold, 0);
    const grossRevenue = platformSales.reduce((sum, s) => sum + s.grossRevenue, 0);
    const platformEarnings = platformSales.reduce((sum, s) => sum + s.platformEarnings, 0);
    const taxes = platformSales.reduce((sum, s) => sum + s.taxes, 0);
    const netRevenue = platformSales.reduce((sum, s) => sum + s.netRevenue, 0);

    return {
      ticketsSold,
      grossRevenue,
      platformEarnings,
      taxes,
      netRevenue,
      ticketsRemaining: eventDetail.capacity - ticketsSold,
      todaySales: todaySales.ticketsSoldToday,
      todayRevenue: todaySales.revenueToday,
    };
  }, [platformSales, eventDetail, todaySales]);

  // Calculate target status
  const targetStatus = useMemo(() => {
    if (!targets.dailyTarget) {
      return { hasTarget: false, actual: todaySales.ticketsSoldToday, target: 0, percentage: 0, status: "no-target" as const };
    }
    const actual = todaySales.ticketsSoldToday;
    const target = targets.dailyTarget;
    const percentage = target > 0 ? (actual / target) * 100 : 0;
    const status = actual >= target ? "over" : "under";
    return { hasTarget: true, actual, target, percentage, status };
  }, [targets.dailyTarget, todaySales.ticketsSoldToday]);

  // Find active ticket period
  const activePeriod = useMemo(() => {
    if (!ticketing || ticketing.categories.length === 0) return null;
    
    const now = new Date();
    let active: { category: TicketCategory; release: TicketRelease } | null = null;
    
    for (const category of ticketing.categories) {
      for (const release of category.releases) {
        if (!release.enabled) continue;
        
        const startDate = release.startDate ? new Date(release.startDate) : null;
        const endDate = release.endDate ? new Date(release.endDate) : null;
        
        // Check if period is active based on dates
        if (startDate && endDate) {
          if (now >= startDate && now <= endDate) {
            active = { category, release };
            break;
          }
        } else if (startDate && now >= startDate) {
          active = { category, release };
          break;
        }
      }
      if (active) break;
    }
    
    return active;
  }, [ticketing]);

  // Calculate event runway
  const eventRunway = useMemo(() => {
    if (!eventDetail) return { daysLeft: 0, totalRemaining: 0 };
    const eventDate = new Date(eventDetail.date);
    const now = new Date();
    const diffTime = eventDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return {
      daysLeft: Math.max(0, daysLeft),
      totalRemaining: kpis.ticketsRemaining,
    };
  }, [eventDetail, kpis.ticketsRemaining]);

  // Calculate missing days for Daily Sales tab
  const missingDaysData = useMemo(() => {
    const today = new Date();
    const rangeStart = new Date(today);
    rangeStart.setDate(rangeStart.getDate() - 14);
    const datesWithEntries = new Set(dailyEntries.map(e => e.date));
    const missing: string[] = [];
    const current = new Date(rangeStart);
    while (current <= today) {
      const dateStr = current.toISOString().split("T")[0];
      if (!datesWithEntries.has(dateStr)) {
        missing.push(dateStr);
      }
      current.setDate(current.getDate() + 1);
    }
    return {
      count: missing.length,
      dates: missing,
      formattedDates: missing.map(d => formatDate(d)),
    };
  }, [dailyEntries]);

  // Calculate date range for table (last 14 days)
  const dateRange = useMemo(() => {
    const today = new Date();
    const rangeStart = new Date(today);
    rangeStart.setDate(rangeStart.getDate() - 14);
    const dates: string[] = [];
    const current = new Date(rangeStart);
    while (current <= today) {
      dates.push(current.toISOString().split("T")[0]);
      current.setDate(current.getDate() + 1);
    }
    return dates.reverse();
  }, []);

  // Get last entry date
  const lastEntryDate = useMemo(() => {
    if (dailyEntries.length === 0) return null;
    const sorted = [...dailyEntries].sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0].date;
  }, [dailyEntries]);

  // State for entry drawer/modal
  const [selectedDateForEntry, setSelectedDateForEntry] = useState<string | null>(null);
  const [entryDrawerOpen, setEntryDrawerOpen] = useState(false);

  // Format currency (for display) - defined once

  // Save daily entries to localStorage
  const saveDailyEntries = (entries: DailyEntry[]) => {
    if (typeof window === "undefined" || !eventId) return;
    try {
      localStorage.setItem(`event_daily_entries_${eventId}`, JSON.stringify(entries));
      setDailyEntries(entries);
    } catch (error) {
      console.warn("Error saving daily entries to localStorage:", error);
    }
  };

  const handleAddEntry = () => {
    if (!entryForm.date || !entryForm.platformId || !entryForm.ticketsSold) return;
    
    const newEntry: DailyEntry = {
      id: Date.now().toString(),
      date: entryForm.date,
      platformId: entryForm.platformId,
      ticketsSold: Number(entryForm.ticketsSold),
      gross: entryForm.gross ? Number(entryForm.gross) : undefined,
    };
    
    saveDailyEntries([...dailyEntries, newEntry]);
    setEntryForm({ date: "", platformId: "", ticketsSold: "", gross: "" });
  };

  const handleAddEntryInDrawer = (date: string, platformId: string, ticketsSold: string, gross: string) => {
    if (!ticketsSold) return;
    
    const newEntry: DailyEntry = {
      id: Date.now().toString(),
      date,
      platformId,
      ticketsSold: Number(ticketsSold),
      gross: gross ? Number(gross) : undefined,
    };
    
    saveDailyEntries([...dailyEntries, newEntry]);
  };

  const handleEditEntry = (entry: DailyEntry) => {
    setEditingEntry(entry);
    setEntryForm({
      date: entry.date,
      platformId: entry.platformId,
      ticketsSold: entry.ticketsSold.toString(),
      gross: entry.gross?.toString() || "",
    });
  };

  const handleUpdateEntry = () => {
    if (!editingEntry || !entryForm.date || !entryForm.platformId || !entryForm.ticketsSold) return;
    
    const updated: DailyEntry = {
      ...editingEntry,
      date: entryForm.date,
      platformId: entryForm.platformId,
      ticketsSold: Number(entryForm.ticketsSold),
      gross: entryForm.gross ? Number(entryForm.gross) : undefined,
    };
    
    saveDailyEntries(dailyEntries.map(e => e.id === editingEntry.id ? updated : e));
    setEditingEntry(null);
    setEntryForm({ date: "", platformId: "", ticketsSold: "", gross: "" });
  };

  const handleDeleteEntry = (id: string) => {
    saveDailyEntries(dailyEntries.filter(e => e.id !== id));
  };

  const saveTargets = (newTargets: EventTargets) => {
    if (typeof window === "undefined" || !eventId) return;
    try {
      localStorage.setItem(`event_targets_${eventId}`, JSON.stringify(newTargets));
      setTargets(newTargets);
    } catch (error) {
      console.warn("Error saving targets to localStorage:", error);
    }
  };

  // Closeout State
  const [closeout, setCloseout] = useState<EventCloseout>({});
  
  useEffect(() => {
    if (typeof window === "undefined" || !eventId) return;
    try {
      const stored = localStorage.getItem(`event_closeout_${eventId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === "object") {
          setCloseout(parsed);
        }
      }
    } catch (error) {
      console.warn("Error loading closeout from localStorage:", error);
    }
  }, [eventId]);

  const saveCloseout = (newCloseout: EventCloseout) => {
    if (typeof window === "undefined" || !eventId) return;
    try {
      localStorage.setItem(`event_closeout_${eventId}`, JSON.stringify(newCloseout));
      setCloseout(newCloseout);
    } catch (error) {
      console.warn("Error saving closeout to localStorage:", error);
    }
  };

  const handleMarkCompleted = () => {
    // Mock: Update event status (in real app, this would call an API)
    alert("Event marked as Completed. (Mock action - would update event status in production)");
  };

  const handleMarkArchived = () => {
    // Mock: Update event status
    alert("Event marked as Archived. (Mock action - would update event status in production)");
  };

  // Check if user can edit Daily Entry
  const canEditDailyEntry = role === "ops" || role === "manager";
  const canViewDailyEntry = canEditDailyEntry;

  // Check if user can access Admin tabs
  const canAccessAdminTabs = role === "manager";

  // Check if user can edit Overview (manager only)
  const canEditOverview = role === "manager";

  // Edit Mode State
  const [isEditMode, setIsEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState({
    capacity: eventDetail?.capacity || 0,
    currency: "USD", // TODO: get from event data
    date: eventDetail?.date || "",
    time: eventDetail?.time || "",
  });

  // Ticketing state already declared above

  const saveTicketing = (updatedTicketing: EventTicketing) => {
    saveEventTicketing(updatedTicketing);
    setTicketing(updatedTicketing);
  };

  const toggleCategoryExpanded = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const expandCategory = (categoryId: string) => {
    setExpandedCategories(new Set([...expandedCategories, categoryId]));
  };

  const handleAddCategory = () => {
    if (!newCategoryType || !ticketing) return;
    
    const newCategory = createTicketCategory(newCategoryType as TicketCategoryType);
    const updated: EventTicketing = {
      ...ticketing,
      categories: [...ticketing.categories, newCategory],
    };
    saveTicketing(updated);
    setNewCategoryType("");
    expandCategory(newCategory.id);
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (!ticketing) return;
    if (ticketing.categories.length <= 1) {
      alert("At least one category is required.");
      return;
    }
    
    const updated: EventTicketing = {
      ...ticketing,
      categories: ticketing.categories.filter(c => c.id !== categoryId),
    };
    saveTicketing(updated);
    const newExpanded = new Set(expandedCategories);
    newExpanded.delete(categoryId);
    setExpandedCategories(newExpanded);
  };

  const handleUpdateRelease = (categoryId: string, releaseId: string, updates: Partial<TicketRelease>) => {
    if (!ticketing) return;
    
    const updated: EventTicketing = {
      ...ticketing,
      categories: ticketing.categories.map(cat => {
        if (cat.id !== categoryId) return cat;
        return {
          ...cat,
          releases: cat.releases.map(rel => {
            if (rel.id !== releaseId) return rel;
            return { ...rel, ...updates };
          }),
        };
      }),
    };
    saveTicketing(updated);
  };

  return (
    <AppShell title="Event Details">
      <div className="space-y-6 mx-auto w-full max-w-6xl px-2 sm:px-4">
        {/* Back link */}
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        {/* Event Header */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-slate-100">{eventDetail.name}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {eventDetail.venue} / {eventDetail.city}
                </span>
                <span className="inline-flex items-center gap-2">
                  <CalendarRange className="h-4 w-4 text-slate-400" />
                  {formatDate(eventDetail.date)} • {eventDetail.time}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[eventDetail.status]}`}
              >
                {eventDetail.status}
              </span>
            </div>
          </div>
        </div>

        {/* Sales & Ticket Period Timeline Chart */}
        <EventTimelineChart
          eventId={eventId}
          dailyEntries={dailyEntries}
          dailyTarget={targets.dailyTarget}
          ticketing={ticketing}
        />

        {/* Tabs - Main Operating Hub */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800/70">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "overview"
                ? "border-b-2 border-blue-500 text-blue-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("daily-sales")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "daily-sales"
                ? "border-b-2 border-blue-500 text-blue-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Daily Sales
          </button>
          <button
            onClick={() => setActiveTab("sales-targets")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "sales-targets"
                ? "border-b-2 border-blue-500 text-blue-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Sales Targets
          </button>
          <button
            onClick={() => setActiveTab("guest-management")}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === "guest-management"
                ? "border-b-2 border-blue-500 text-blue-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Guest Management
          </button>
          {canAccessAdminTabs && (
          <button
                onClick={() => setActiveTab("closeout")}
            className={`px-4 py-2 text-sm font-medium transition ${
                  activeTab === "closeout"
                  ? "border-b-2 border-blue-500 text-blue-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
              Event Closeout
          </button>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Edit Mode Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-100">Event Overview</h2>
              {canEditOverview && (
                <div className="flex items-center gap-2">
                  {isEditMode && (
                    <span className="text-xs font-medium text-blue-400 bg-blue-500/20 px-2 py-1 rounded border border-blue-500/30">
                      Editing mode
                    </span>
                  )}
                  {!isEditMode ? (
            <button
                      onClick={() => {
                        setIsEditMode(true);
                        setEditFormData({
                          capacity: eventDetail.capacity,
                          currency: "USD",
                          date: eventDetail.date,
                          time: eventDetail.time,
                        });
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/20 px-4 py-2 text-sm font-medium text-blue-400 transition hover:bg-blue-500/30"
                    >
                      <Edit2 className="h-4 w-4" />
                      Edit Overview
            </button>
                  ) : (
                    <div className="flex gap-2">
              <button
                        onClick={() => {
                          // TODO: Save changes via API
                          setIsEditMode(false);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700"
                      >
                        <Save className="h-4 w-4" />
                        Save
              </button>
              <button
                        onClick={() => {
                          setIsEditMode(false);
                          setEditFormData({
                            capacity: eventDetail.capacity,
                            currency: "USD",
                            date: eventDetail.date,
                            time: eventDetail.time,
                          });
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
                      >
                        <X className="h-4 w-4" />
                        Cancel
              </button>
                    </div>
                  )}
                </div>
          )}
        </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Today's Sales */}
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Today's Sales</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{kpis.todaySales.toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatCurrency(kpis.todayRevenue || 0)} revenue
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Clock className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              {/* Target Status */}
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Target Status</p>
                    {targetStatus.hasTarget ? (
                      <>
                        <p className="mt-2 text-2xl font-bold text-slate-100">
                          {targetStatus.actual} / {targetStatus.target}
                        </p>
                        <p className={`mt-1 text-xs font-medium ${
                          targetStatus.status === "over" ? "text-green-400" : "text-yellow-400"
                        }`}>
                          {targetStatus.status === "over" ? "✅" : "⚠️"} {targetStatus.percentage.toFixed(1)}%
                          {targetStatus.status === "over" 
                            ? ` (${((targetStatus.actual / targetStatus.target - 1) * 100).toFixed(1)}% over)`
                            : ` (${((1 - targetStatus.actual / targetStatus.target) * 100).toFixed(1)}% under)`
                          }
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 text-lg font-semibold text-slate-400">No target defined</p>
                        <p className="mt-1 text-xs text-slate-500">Set daily target in Sales Targets tab</p>
                      </>
                    )}
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Target className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              {/* Active Ticket Period */}
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Active Period</p>
                    {activePeriod ? (
                      <>
                        <p className="mt-2 text-lg font-bold text-slate-100">{activePeriod.release.releaseType}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {activePeriod.category.categoryType}
                        </p>
                        {activePeriod.release.endDate && (
                          <p className="mt-1 text-xs text-slate-500">
                            {Math.ceil((new Date(activePeriod.release.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days left
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="mt-2 text-lg font-semibold text-slate-400">No active period</p>
                        <p className="mt-1 text-xs text-slate-500">Configure periods in edit mode</p>
                      </>
                    )}
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <Ticket className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>

              {/* Event Runway */}
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Event Runway</p>
                    <p className="mt-2 text-2xl font-bold text-slate-100">{eventRunway.daysLeft}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {eventRunway.totalRemaining.toLocaleString()} tickets remaining
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-3">
                    <CalendarRange className="h-6 w-6 text-slate-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Editable Event Fields (Edit Mode Only) */}
            {isEditMode && (
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
                <h3 className="mb-4 text-lg font-semibold text-slate-100">Event Settings</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Total Capacity *</label>
                    <input
                      type="number"
                      min="0"
                      value={editFormData.capacity}
                      onChange={(e) => setEditFormData({ ...editFormData, capacity: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      required
                    />
                </div>
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Currency</label>
                    <select
                      value={editFormData.currency}
                      onChange={(e) => setEditFormData({ ...editFormData, currency: e.target.value })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="TRY">TRY</option>
                    </select>
                </div>
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Event Date</label>
                    <input
                      type="date"
                      value={editFormData.date}
                      onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    />
                </div>
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Event Time</label>
                    <input
                      type="time"
                      value={editFormData.time}
                      onChange={(e) => setEditFormData({ ...editFormData, time: e.target.value })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    />
                </div>
            </div>
          </div>
        )}

            {/* Ticket Categories & Periods (Edit Mode Only) */}
            {isEditMode && ticketing && (
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
                <h3 className="mb-4 text-lg font-semibold text-slate-100">Ticket Categories & Periods</h3>
              <div className="space-y-4">
                {ticketing.categories.map((category) => {
                    const periodCapacitiesSum = category.releases
                      .filter(r => r.enabled)
                      .reduce((sum, r) => sum + (r.capacity || 0), 0);
                    // Note: Category doesn't have capacity - only releases do
                    // We'll show a warning if total period capacities seem excessive

                  return (
                      <div key={category.id} className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                        <div className="mb-4">
                          <h4 className="text-base font-semibold text-slate-100">{category.categoryType}</h4>
                          <p className="mt-1 text-xs text-slate-400">
                            Total period capacity: {periodCapacitiesSum.toLocaleString()}
                            </p>
                          </div>
                        <div className="mt-4 space-y-3">
                          <p className="text-sm font-medium text-slate-300">Ticket Periods (Releases)</p>
                          {category.releases.map((release) => (
                            <div key={release.id} className="rounded border border-slate-800/50 bg-slate-900/40 p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-sm font-medium text-slate-200">{release.releaseType}</span>
                                  {release.releaseType === "Door Sales" && (
                                  <span className="text-xs text-blue-400">Platform/Period only</span>
                                  )}
                                </div>
                              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                                  <div>
                                  <label className="mb-1 block text-xs font-medium text-slate-400">Period Capacity</label>
                                    <input
                                      type="number"
                                      min="0"
                                    value={release.capacity || ""}
                                    onChange={(e) => {
                                        handleUpdateRelease(category.id, release.id, {
                                        capacity: Number(e.target.value) || 0,
                                      });
                                    }}
                                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>
                                  <div>
                                  <label className="mb-1 block text-xs font-medium text-slate-400">Period Price</label>
                                    <input
                                      type="number"
                                    step="0.01"
                                      min="0"
                                    value={release.price || ""}
                                    onChange={(e) => {
                                        handleUpdateRelease(category.id, release.id, {
                                        price: Number(e.target.value) || 0,
                                      });
                                    }}
                                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">Start Date</label>
                                    <input
                                      type="date"
                                      value={release.startDate || ""}
                                    onChange={(e) => {
                                        handleUpdateRelease(category.id, release.id, {
                                          startDate: e.target.value || undefined,
                                      });
                                    }}
                                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">End Date</label>
                                    <input
                                      type="date"
                                      value={release.endDate || ""}
                                    onChange={(e) => {
                                        handleUpdateRelease(category.id, release.id, {
                                          endDate: e.target.value || undefined,
                                      });
                                    }}
                                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>
                                </div>
                            </div>
                          ))}
                        </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

            {/* Revenue Snapshot */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Revenue Snapshot</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                  <span className="text-sm text-slate-300">Gross Revenue</span>
                  <span className="text-lg font-bold text-slate-100">{formatCurrency(kpis.grossRevenue)}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                  <span className="text-sm text-slate-300">Platform Fees</span>
                  <span className="text-lg font-bold text-red-400">-{formatCurrency(kpis.platformEarnings)}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                  <span className="text-sm text-slate-300">Taxes</span>
                  <span className="text-lg font-bold text-yellow-400">-{formatCurrency(kpis.taxes)}</span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm font-semibold text-slate-200">Net Revenue</span>
                  <span className="text-xl font-bold text-green-400">{formatCurrency(kpis.netRevenue)}</span>
                </div>
              </div>
            </div>

            {/* Guest List Status */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Guest List Status</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                  <p className="text-xs font-medium text-slate-400 mb-1">Total Guest Capacity</p>
                  <p className="text-2xl font-bold text-slate-100">
                    {closeout.guestListCount || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Allocated guest spots</p>
                </div>
                <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                  <p className="text-xs font-medium text-slate-400 mb-1">Guest Entries</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {closeout.guestListCount || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Checked in at door</p>
                </div>
                <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                  <p className="text-xs font-medium text-slate-400 mb-1">Remaining</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    {Math.max(0, (closeout.guestListCount || 0) - (closeout.guestListCount || 0))}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Available spots</p>
                </div>
              </div>
              <div className="mt-4">
                <Link
                  href={`/events/${eventId}/guest-list`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition"
                >
                  View Guest List Details →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Daily Sales Tab */}
        {activeTab === "daily-sales" && (
          <div className="space-y-6">
            {/* Top Summary Bar */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Today's Sold</p>
                <p className="mt-2 text-2xl font-bold text-slate-100">{kpis.todaySales.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Today's Revenue</p>
                <p className="mt-2 text-2xl font-bold text-slate-100">{formatCurrency(kpis.todayRevenue || 0)}</p>
              </div>
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Missing Days</p>
                <p className="mt-2 text-2xl font-bold text-yellow-400">{missingDaysData.count}</p>
              </div>
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Last Entry</p>
                <p className="mt-2 text-lg font-bold text-slate-100">
                  {lastEntryDate ? formatDate(lastEntryDate) : "—"}
                </p>
              </div>
            </div>

            {/* Missing Days Alert */}
            {missingDaysData.count > 0 && (
              <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-yellow-400">
                      Missing entries: {missingDaysData.count} days
                    </p>
                    <p className="mt-1 text-sm text-yellow-300">
                      {missingDaysData.formattedDates.slice(0, 5).join(", ") + (missingDaysData.formattedDates.length > 5 ? "..." : "")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const today = new Date().toISOString().split("T")[0];
                        setSelectedDateForEntry(today);
                        setEntryDrawerOpen(true);
                      }}
                      className="rounded-lg bg-yellow-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-yellow-700"
                    >
                      Add Today
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Platform Daily Tracking Table */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-100">Daily Sales by Platform</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Last 14 days</span>
                </div>
              </div>
              
              {dailyEntries.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-slate-400 mb-4">No daily sales entries yet</p>
                  <button
                    onClick={() => {
                      const today = new Date().toISOString().split("T")[0];
                      setSelectedDateForEntry(today);
                      setEntryDrawerOpen(true);
                    }}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    Add First Entry
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-800/70">
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Date</th>
                        {platforms.map((p) => (
                          <th key={p.id} className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">
                            {p.platform}
                          </th>
                        ))}
                        <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Total</th>
                        <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wide text-slate-400">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {dateRange.map((dateStr) => {
                        const dateEntries = dailyEntries.filter(e => e.date === dateStr);
                        const platformData = platforms.map(p => {
                          const entry = dateEntries.find(e => e.platformId === p.id);
                          return {
                            tickets: entry?.ticketsSold || 0,
                            revenue: entry?.gross || 0,
                          };
                        });
                        const totalTickets = platformData.reduce((sum, p) => sum + p.tickets, 0);
                        const totalRevenue = platformData.reduce((sum, p) => sum + p.revenue, 0);
                        const hasAnyEntry = dateEntries.length > 0;
                        const status = hasAnyEntry ? "Complete" : "Missing";

                        return (
                          <tr
                            key={dateStr}
                            onClick={() => {
                              setSelectedDateForEntry(dateStr);
                              setEntryDrawerOpen(true);
                            }}
                            className="cursor-pointer transition hover:bg-slate-800/30"
                          >
                            <td className="px-4 py-3 text-sm text-slate-300">{formatDate(dateStr)}</td>
                            {platformData.map((data, idx) => (
                              <td key={idx} className="px-4 py-3 text-right text-sm text-slate-300">
                                {data.tickets > 0 ? (
                                  <>
                                    {data.tickets.toLocaleString()}
                                    {data.revenue > 0 && (
                                      <span className="ml-2 text-xs text-slate-500">
                                        ${data.revenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-slate-600">—</span>
                                )}
                              </td>
                            ))}
                            <td className="px-4 py-3 text-right text-sm font-medium text-slate-100">
                              {totalTickets > 0 ? (
                                <>
                                  {totalTickets.toLocaleString()}
                                  {totalRevenue > 0 && (
                                    <span className="ml-2 text-xs text-slate-400">
                                      ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                    </span>
                                  )}
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                status === "Complete"
                                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                                  : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                              }`}>
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Entry Drawer/Modal */}
            {entryDrawerOpen && selectedDateForEntry && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEntryDrawerOpen(false)}>
                <div className="w-full max-w-2xl rounded-xl border border-slate-800/70 bg-slate-900 p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-100">
                      Daily Sales Entry - {formatDate(selectedDateForEntry)}
                    </h3>
                    <button
                      onClick={() => {
                        setEntryDrawerOpen(false);
                        setSelectedDateForEntry(null);
                        setEntryForm({ date: "", platformId: "", ticketsSold: "", gross: "" });
                        setEditingEntry(null);
                      }}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {platforms.map((platform) => {
                      const existingEntry = dailyEntries.find(
                        e => e.date === selectedDateForEntry && e.platformId === platform.id
                      );
                      const isEditing = editingEntry?.id === existingEntry?.id;
                      
                      return (
                        <div key={platform.id} className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="font-medium text-slate-200">{platform.platform}</h4>
                            {existingEntry && !isEditing && (
                              <button
                                onClick={() => {
                                  setEditingEntry(existingEntry);
                                  setEntryForm({
                                    date: existingEntry.date,
                                    platformId: existingEntry.platformId,
                                    ticketsSold: existingEntry.ticketsSold.toString(),
                                    gross: existingEntry.gross?.toString() || "",
                                  });
                                }}
                                className="text-xs text-blue-400 hover:text-blue-300"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                          
                          {isEditing || !existingEntry ? (
                            <div className="space-y-3">
                              <div>
                                <label className="mb-1 block text-xs text-slate-400">Tickets Sold</label>
                                <input
                                  type="number"
                                  value={isEditing ? entryForm.ticketsSold : (existingEntry ? existingEntry.ticketsSold.toString() : "")}
                                  onChange={(e) => {
                                    if (isEditing) {
                                      setEntryForm({ ...entryForm, ticketsSold: e.target.value });
                                    } else {
                                      setEntryForm({
                                        date: selectedDateForEntry,
                                        platformId: platform.id,
                                        ticketsSold: e.target.value,
                                        gross: "",
                                      });
                                    }
                                  }}
                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                  placeholder="0"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-slate-400">Revenue (Optional)</label>
                                <input
                                  type="number"
                                  value={
                                    isEditing 
                                      ? entryForm.gross 
                                      : (entryForm.platformId === platform.id && entryForm.date === selectedDateForEntry
                                          ? entryForm.gross
                                          : existingEntry 
                                            ? existingEntry.gross?.toString() || "" 
                                            : "")
                                  }
                                  onChange={(e) => {
                                    if (isEditing) {
                                      setEntryForm({ ...entryForm, gross: e.target.value });
                                    } else {
                                      setEntryForm({
                                        date: selectedDateForEntry,
                                        platformId: platform.id,
                                        ticketsSold: entryForm.platformId === platform.id ? entryForm.ticketsSold : "",
                                        gross: e.target.value,
                                      });
                                    }
                                  }}
                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                  placeholder="0.00"
                                />
                              </div>
                              <div className="flex gap-2">
                                {isEditing ? (
                                  <>
                                    <button
                                      onClick={() => {
                                        handleUpdateEntry();
                                        setEntryDrawerOpen(false);
                                        setSelectedDateForEntry(null);
                                      }}
                                      className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
                                    >
                                      Update
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingEntry(null);
                                        setEntryForm({ date: "", platformId: "", ticketsSold: "", gross: "" });
                                      }}
                                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={() => {
                                      const ticketsValue = isEditing ? entryForm.ticketsSold : (existingEntry ? existingEntry.ticketsSold.toString() : entryForm.ticketsSold);
                                      const grossValue = isEditing ? entryForm.gross : (existingEntry ? existingEntry.gross?.toString() || "" : entryForm.gross);
                                      
                                      if (!ticketsValue) {
                                        // Just update form state for this platform
                                        setEntryForm({
                                          date: selectedDateForEntry,
                                          platformId: platform.id,
                                          ticketsSold: "",
                                          gross: "",
                                        });
                                        return;
                                      }
                                      
                                      handleAddEntryInDrawer(selectedDateForEntry, platform.id, ticketsValue, grossValue || "");
                                      setEntryForm({ date: "", platformId: "", ticketsSold: "", gross: "" });
                                    }}
                                    disabled={
                                      !(entryForm.platformId === platform.id && entryForm.date === selectedDateForEntry && entryForm.ticketsSold) 
                                      && !existingEntry
                                    }
                                    className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    Add Entry
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-slate-300">
                              <p>Tickets: {existingEntry.ticketsSold.toLocaleString()}</p>
                              {existingEntry.gross && (
                                <p>Revenue: {formatCurrency(existingEntry.gross)}</p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sales Targets Tab */}
        {activeTab === "sales-targets" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Sales Targets</h2>
              <div className="space-y-6">
                {/* Target Inputs */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Daily Target</label>
                    <input
                      type="number"
                      value={targets.dailyTarget || ""}
                      onChange={(e) => saveTargets({ ...targets, dailyTarget: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                    />
              </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Weekly Target</label>
                    <input
                      type="number"
                      value={targets.weeklyTarget || ""}
                      onChange={(e) => saveTargets({ ...targets, weeklyTarget: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                    />
            </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Total Target</label>
                    <input
                      type="number"
                      value={targets.totalTarget || ""}
                      onChange={(e) => saveTargets({ ...targets, totalTarget: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* Progress Tracking */}
                <div className="space-y-4 pt-4 border-t border-slate-800/70">
                  <h3 className="text-sm font-semibold text-slate-200">Progress vs Targets</h3>
                  
                  {/* Daily Progress */}
                  {targets.dailyTarget && (
                    <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-slate-300">Daily Target</span>
                        <span className="text-sm font-medium text-slate-200">
                          {kpis.todaySales.toLocaleString()} / {targets.dailyTarget.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-800/50 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${Math.min(100, (kpis.todaySales / targets.dailyTarget) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {kpis.todaySales >= targets.dailyTarget
                          ? `✅ ${((kpis.todaySales / targets.dailyTarget - 1) * 100).toFixed(1)}% ahead of target`
                          : `⚠️ ${((1 - kpis.todaySales / targets.dailyTarget) * 100).toFixed(1)}% behind target`}
                      </p>
          </div>
        )}

                  {/* Total Progress */}
                  {targets.totalTarget && (
                    <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-slate-300">Total Target</span>
                        <span className="text-sm font-medium text-slate-200">
                          {kpis.ticketsSold.toLocaleString()} / {targets.totalTarget.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-800/50 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{ width: `${Math.min(100, (kpis.ticketsSold / targets.totalTarget) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {kpis.ticketsSold >= targets.totalTarget
                          ? `✅ Target achieved! ${((kpis.ticketsSold / targets.totalTarget - 1) * 100).toFixed(1)}% over`
                          : `📊 ${((kpis.ticketsSold / targets.totalTarget) * 100).toFixed(1)}% of target reached`}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Guest Management Tab */}
        {activeTab === "guest-management" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Guest Management</h2>
              <div className="space-y-6">
                {/* Guest Quota Summary */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-200">Guest Quota Summary</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                      <p className="text-xs font-medium text-slate-400 mb-1">Total Guest Capacity</p>
                      <p className="text-2xl font-bold text-slate-100">{closeout.guestListCount || 0}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                      <p className="text-xs font-medium text-slate-400 mb-1">Allocated</p>
                      <p className="text-2xl font-bold text-blue-400">{closeout.guestListCount || 0}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                      <p className="text-xs font-medium text-slate-400 mb-1">Remaining</p>
                      <p className="text-2xl font-bold text-yellow-400">
                        {Math.max(0, (closeout.guestListCount || 0) - (closeout.guestListCount || 0))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sponsor / Person Allocations */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-200">Allocations</h3>
                  <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                    <p className="text-sm text-slate-400">
                      Guest list allocations will be displayed here. Link to detailed guest list management.
                    </p>
                    <Link
                      href={`/events/${eventId}/guest-list`}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition"
                    >
                      Manage Guest Allocations →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Event Closeout Tab */}
        {activeTab === "closeout" && canAccessAdminTabs && (
          <div className="space-y-6">
            {/* Live Accumulated Revenue Breakdown */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Live Accumulated Revenue</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</p>
                  <p className="mt-2 text-xl font-bold text-slate-100">{formatCurrency(kpis.grossRevenue)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Platform Fees</p>
                  <p className="mt-2 text-xl font-bold text-slate-300">{formatCurrency(kpis.platformEarnings)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Commission: {formatCurrency(platformSales.reduce((sum, s) => sum + s.commission, 0))}
                    <br />
                    Card Fee: {formatCurrency(platformSales.reduce((sum, s) => sum + s.cardFee, 0))}
                    <br />
                    Service Fee: {formatCurrency(platformSales.reduce((sum, s) => sum + s.serviceFee, 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Taxes</p>
                  <p className="mt-2 text-xl font-bold text-slate-300">{formatCurrency(kpis.taxes)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Net Revenue</p>
                  <p className="mt-2 text-xl font-bold text-green-400">{formatCurrency(kpis.netRevenue)}</p>
                </div>
              </div>
            </div>

            {/* Per Platform Totals Table */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800/70">
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">Platform</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Tickets</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Gross Revenue</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Platform Fees</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Taxes</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-400">Net Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {platformSales.map((sale) => (
                      <tr key={sale.platformId} className="transition hover:bg-slate-800/30">
                        <td className="px-6 py-4 text-sm font-medium text-slate-100">{sale.platformName}</td>
                        <td className="px-6 py-4 text-right text-sm text-slate-300">{sale.ticketsSold.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(sale.grossRevenue)}</td>
                        <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(sale.platformEarnings)}</td>
                        <td className="px-6 py-4 text-right text-sm text-slate-300">{formatCurrency(sale.taxes)}</td>
                        <td className="px-6 py-4 text-right text-sm font-medium text-slate-100">{formatCurrency(sale.netRevenue)}</td>
                      </tr>
                    ))}
                    {platformSales.length > 0 && (
                      <tr className="border-t-2 border-slate-700 bg-slate-800/40">
                        <td className="px-6 py-4 text-sm font-semibold text-slate-100">TOTAL</td>
                        <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{kpis.ticketsSold.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(kpis.grossRevenue)}</td>
                        <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(kpis.platformEarnings)}</td>
                        <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(kpis.taxes)}</td>
                        <td className="px-6 py-4 text-right text-sm font-semibold text-slate-100">{formatCurrency(kpis.netRevenue)}</td>
                          </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {platformSales.length === 0 && (
                <div className="px-6 py-12 text-center text-slate-400">No platform sales data available.</div>
              )}
            </div>
          </div>
        )}

        {/* Removed old ticketing tab - content moved to Overview */}

        {/* Removed old daily-entry tab - content moved to Overview */}

        {/* Removed old targets tab - replaced with sales-targets */}
        {/* {activeTab === "targets" && canAccessAdminTabs && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Event Targets</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Daily Target (Tickets)</label>
                  <input
                    type="number"
                    value={targets.dailyTarget || ""}
                    onChange={(e) => saveTargets({ ...targets, dailyTarget: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    placeholder="Enter daily target"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Weekly Target (Tickets)</label>
                  <input
                    type="number"
                    value={targets.weeklyTarget || ""}
                    onChange={(e) => saveTargets({ ...targets, weeklyTarget: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    placeholder="Enter weekly target"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Total Target (Tickets)</label>
                  <input
                    type="number"
                    value={targets.totalTarget || ""}
                    onChange={(e) => saveTargets({ ...targets, totalTarget: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    placeholder="Enter total target"
                  />
                </div>
                <p className="text-sm text-slate-500">
                  These targets will be reflected in Overview/Ticket Sales as "behind/ahead of target" indicators (placeholder for now).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Event Closeout Tab */}
        {activeTab === "closeout" && canAccessAdminTabs && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Event Closeout</h2>
              <div className="space-y-6">
                {/* Door Sales */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-200">Door Sales</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Card / POS Sales</label>
                    <input
                      type="number"
                      value={closeout.doorSalesCard || ""}
                      onChange={(e) => saveCloseout({ ...closeout, doorSalesCard: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                        disabled={eventDetail.status === "Completed" || eventDetail.status === "Archived"}
                    />
                  </div>
                  <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Cash Sales</label>
                    <input
                      type="number"
                      value={closeout.doorSalesCash || ""}
                      onChange={(e) => saveCloseout({ ...closeout, doorSalesCash: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                        disabled={eventDetail.status === "Completed" || eventDetail.status === "Archived"}
                    />
                  </div>
                  </div>
                  {(closeout.doorSalesCard || closeout.doorSalesCash) && (
                    <div className="mt-3 rounded-lg border border-slate-800/50 bg-slate-950/50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-300">Total Door Sales</span>
                        <span className="text-lg font-bold text-green-400">
                          {formatCurrency((closeout.doorSalesCard || 0) + (closeout.doorSalesCash || 0))}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Staff & Gate Operations */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-200">Staff & Gate Operations</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Guest List Count</label>
                    <input
                      type="number"
                      value={closeout.guestListCount || ""}
                      onChange={(e) => saveCloseout({ ...closeout, guestListCount: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                        disabled={eventDetail.status === "Completed" || eventDetail.status === "Archived"}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Total Entries (People In)</label>
                    <input
                      type="number"
                      value={closeout.totalEntries || ""}
                      onChange={(e) => saveCloseout({ ...closeout, totalEntries: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                      placeholder="0"
                        disabled={eventDetail.status === "Completed" || eventDetail.status === "Archived"}
                    />
                  </div>
                </div>
                </div>

                {/* Notes, Feedback, Issues */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-200">Notes, Feedback & Issues</h3>
                  <textarea
                    value={closeout.notes || ""}
                    onChange={(e) => saveCloseout({ ...closeout, notes: e.target.value || undefined })}
                    rows={6}
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    placeholder="Add closeout notes, feedback, issues, or any important information..."
                    disabled={eventDetail.status === "Completed" || eventDetail.status === "Archived"}
                  />
                </div>

                {/* Close Event */}
                <div className="pt-4 border-t border-slate-800/70">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-200">Close Event</h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Once closed, the event becomes read-only. All data will be preserved.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {eventDetail.status !== "Completed" && eventDetail.status !== "Archived" && (
                        <>
                  <button
                    onClick={handleMarkCompleted}
                    className="rounded-lg border border-green-500/30 bg-green-500/20 px-4 py-2 text-sm font-medium text-green-400 transition hover:bg-green-500/30"
                  >
                    Mark as Completed
                  </button>
                  <button
                    onClick={handleMarkArchived}
                    className="rounded-lg border border-slate-500/30 bg-slate-500/20 px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-500/30"
                  >
                    Mark as Archived
                  </button>
                        </>
                      )}
                      {(eventDetail.status === "Completed" || eventDetail.status === "Archived") && (
                        <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 px-4 py-2 text-sm text-slate-400">
                          Event is {eventDetail.status.toLowerCase()} (read-only)
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
