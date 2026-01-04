"use client";

import { use, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ArrowLeft, Users, Save, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { findEventById } from "@/lib/events";
import { getEventTicketing } from "@/lib/ticketing";
import {
  type EventGuestList,
  type GuestListCategory,
  type GuestListAllocationMode,
  getEventGuestList,
  saveEventGuestList,
  initializeEventGuestList,
  calculateAllocations,
  validateGuestList,
  getTotalAllocated,
} from "@/lib/guest-list";

export default function GuestListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const eventId = resolvedParams?.id?.trim() || "";

  // Get event data
  const eventDetail = eventId ? findEventById(eventId) : null;
  const ticketing = eventId ? getEventTicketing(eventId) : null;

  // Guest List state
  const [guestList, setGuestList] = useState<EventGuestList | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load guest list on mount
  useEffect(() => {
    if (!eventId) return;
    const existing = getEventGuestList(eventId);
    if (existing) {
      setGuestList(existing);
    } else {
      const initialized = initializeEventGuestList(eventId);
      setGuestList(initialized);
    }
  }, [eventId]);

  // Determine enabled categories from ticketing
  const enabledCategories = useMemo<GuestListCategory[]>(() => {
    const categories: GuestListCategory[] = ["normal"]; // Always include normal
    
    if (!ticketing) return categories;
    
    ticketing.categories.forEach((cat) => {
      if (cat.categoryType === "VIP") {
        categories.push("vip");
      } else if (cat.categoryType === "Backstage") {
        categories.push("backstage");
      } else if (cat.id?.startsWith("category-golden-circle-")) {
        categories.push("goldenCircle");
      } else if (cat.id?.startsWith("category-door-sales-")) {
        categories.push("doorSales");
      }
    });
    
    return categories;
  }, [ticketing]);

  // Calculate current allocations based on mode
  const currentAllocations = useMemo(() => {
    if (!guestList) return { normal: 0 };
    
    return calculateAllocations(
      guestList.total,
      guestList.allocationMode,
      enabledCategories,
      guestList.allocationMode === "custom" ? guestList.allocations : undefined
    );
  }, [guestList, enabledCategories]);

  // Validation
  const validation = useMemo(() => {
    if (!guestList) return { valid: true, errors: [] };
    return validateGuestList(guestList, enabledCategories);
  }, [guestList, enabledCategories]);

  // Handle save
  const handleSave = () => {
    if (!guestList || !validation.valid) return;
    
    setIsSaving(true);
    saveEventGuestList(guestList);
    
    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 300);
  };

  // Update guest list
  const updateGuestList = (updates: Partial<EventGuestList>) => {
    if (!guestList) return;
    setGuestList({ ...guestList, ...updates });
  };

  // Handle allocation mode change
  const handleAllocationModeChange = (mode: GuestListAllocationMode) => {
    if (!guestList) return;
    
    const newAllocations = calculateAllocations(
      guestList.total,
      mode,
      enabledCategories,
      mode === "custom" ? guestList.allocations : undefined
    );
    
    updateGuestList({
      allocationMode: mode,
      allocations: newAllocations,
    });
  };

  // Handle total change
  const handleTotalChange = (total: number) => {
    if (!guestList) return;
    
    const newAllocations = calculateAllocations(
      total,
      guestList.allocationMode,
      enabledCategories,
      guestList.allocationMode === "custom" ? guestList.allocations : undefined
    );
    
    updateGuestList({
      total,
      allocations: newAllocations,
    });
  };

  // Handle custom allocation change
  const handleCustomAllocationChange = (category: GuestListCategory, value: number) => {
    if (!guestList || guestList.allocationMode !== "custom") return;
    
    const newAllocations = {
      ...guestList.allocations,
      [category]: Math.max(0, value),
    };
    
    updateGuestList({ allocations: newAllocations });
  };

  // Early returns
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

  if (!guestList) {
    return (
      <AppShell title="Loading...">
        <div className="p-8 text-center">
          <p className="text-slate-400">Loading guest list...</p>
        </div>
      </AppShell>
    );
  }

  const allocatedTotal = getTotalAllocated(currentAllocations);
  const remaining = guestList.total - allocatedTotal;

  return (
    <AppShell title="Guest List">
      <div className="space-y-6 mx-auto w-full max-w-4xl px-2 sm:px-4">
        {/* Back link */}
        <Link
          href={`/events/${eventId}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event
        </Link>

        {/* Header */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-slate-100">Guest List</h1>
              <p className="text-sm text-slate-400">{eventDetail.name}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                disabled={!validation.valid || isSaving}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  validation.valid && !isSaving
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-slate-700 text-slate-400 cursor-not-allowed"
                }`}
              >
                {isSaving ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </button>
              {saveSuccess && (
                <div className="flex items-center gap-2 text-sm text-green-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Saved
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {!validation.valid && validation.errors.length > 0 && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-red-400 mb-2">Validation Errors</h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-300">
                  {validation.errors.map((error, idx) => (
                    <li key={idx}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Enable/Disable Toggle */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Enable Guest List</h2>
              <p className="mt-1 text-sm text-slate-400">
                Guest list tickets consume capacity but are not part of sold tickets
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={guestList.enabled}
                onChange={(e) => updateGuestList({ enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>

        {guestList.enabled && (
          <>
            {/* Total Guest List */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-200 mb-2">
                    Total Guest List
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={guestList.total || ""}
                    onChange={(e) => handleTotalChange(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="0"
                  />
                  <p className="mt-2 text-xs text-slate-400">
                    Total number of guest list tickets. Cannot exceed event capacity ({eventDetail.capacity.toLocaleString()}).
                  </p>
                </div>

                {/* Allocation Summary */}
                <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Total Allocated:</span>
                    <span className={`font-medium ${allocatedTotal > guestList.total ? "text-red-400" : "text-slate-200"}`}>
                      {allocatedTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-slate-400">Remaining:</span>
                    <span className={`font-medium ${remaining < 0 ? "text-red-400" : remaining === 0 ? "text-green-400" : "text-slate-200"}`}>
                      {remaining.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Allocation Mode */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-200 mb-2">
                    Allocation Mode
                  </label>
                  <select
                    value={guestList.allocationMode}
                    onChange={(e) => handleAllocationModeChange(e.target.value as GuestListAllocationMode)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all-to-normal">All to Normal</option>
                    <option value="split-evenly">Split Evenly</option>
                    <option value="custom">Custom</option>
                  </select>
                  <p className="mt-2 text-xs text-slate-400">
                    {guestList.allocationMode === "all-to-normal" && "All guest list tickets will be allocated to Normal category."}
                    {guestList.allocationMode === "split-evenly" && "Guest list will be divided equally among all enabled ticket categories."}
                    {guestList.allocationMode === "custom" && "Manually allocate guest list tickets per category."}
                  </p>
                </div>
              </div>
            </div>

            {/* Allocations by Category */}
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4">Category Allocations</h2>
              
              <div className="space-y-4">
                {enabledCategories.map((category) => {
                  const categoryLabel = {
                    normal: "Normal",
                    vip: "VIP",
                    backstage: "Backstage",
                    goldenCircle: "Golden Circle",
                    doorSales: "Door Sales",
                  }[category];

                  const isEditable = guestList.allocationMode === "custom";
                  const value = currentAllocations[category] || 0;

                  return (
                    <div key={category} className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <label className="block text-sm font-medium text-slate-200 mb-2">
                            {categoryLabel}
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={guestList.total}
                            value={isEditable ? (value || "") : value}
                            onChange={(e) => {
                              if (isEditable) {
                                handleCustomAllocationChange(category, Number(e.target.value) || 0);
                              }
                            }}
                            disabled={!isEditable}
                            className={`w-full rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                              !isEditable ? "cursor-not-allowed opacity-60" : ""
                            }`}
                            placeholder="0"
                          />
                        </div>
                        <div className="ml-4 flex items-center">
                          <div className="rounded-lg bg-slate-700/50 p-3">
                            <Users className="h-5 w-5 text-slate-300" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Info Box */}
              <div className="mt-6 rounded-lg border border-blue-500/30 bg-blue-500/10 p-4">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 text-sm text-blue-300">
                    <p className="font-medium mb-1">About Guest List</p>
                    <p>
                      Guest list tickets consume event capacity but are not counted as sold tickets. 
                      They are typically allocated to artists, staff, media, or VIP guests.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {!guestList.enabled && (
          <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">
                Guest list is currently disabled. Enable it above to start managing guest list allocations.
              </p>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}






