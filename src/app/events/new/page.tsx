"use client";

import { AppShell } from "@/components/app-shell";
import { ArrowLeft, ChevronDown, ChevronUp, Plus, Trash2, CheckCircle2, AlertCircle, Circle, Wifi, WifiOff, Save, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  type TicketCategory,
  type TicketRelease,
  type TicketCategoryType,
  type ReleaseTransitionLogic,
  RELEASE_ORDER,
  createTicketCategory,
  saveEventTicketing,
} from "@/lib/ticketing";
import { getAllUsers } from "@/lib/user-management";
import { useAutosave } from "@/hooks/useAutosave";
import { useRestoreDraft } from "@/hooks/useRestoreDraft";
import { type EventDraft } from "@/lib/autosave";
import { getTimezoneForCity } from "@/lib/city-timezone";
import { getVenueData } from "@/lib/venue-data";
import { findPlatformById } from "@/lib/platforms";

type TimeTableBilling = "Headliner" | "Subheadliner" | "Undercard";

type TimeTableSlot = {
  id: string;
  roomId: string;
  startTime: string;
  endTime: string;
  artistName: string;
  billing: TimeTableBilling;
};

type TimeTableRoom = {
  id: string;
  name: string;
  isDefault: boolean;
  slots: TimeTableSlot[];
};

// Guest List Distribution Types
type GuestListRecipientType = "Sponsor" | "Person" | "Partner" | "Staff" | "Artist";
type GuestListStatus = "Reserved" | "Confirmed" | "Used";
type GuestListCategory = "Normal" | "VIP" | "Backstage" | "Golden Circle";

interface GuestListDistributionEntry {
  id: string;
  recipientType: GuestListRecipientType;
  name: string;
  category: GuestListCategory;
  quantity: number;
  notes?: string;
  status: GuestListStatus;
}

// Guest Distribution Form Component
interface GuestDistributionFormProps {
  entry?: GuestListDistributionEntry;
  guestListAllocations: { normal: number; vip?: number; backstage?: number; goldenCircle?: number };
  guestListDistributions: GuestListDistributionEntry[];
  hasVIP: boolean;
  hasBackstage: boolean;
  hasGoldenCircle: boolean;
  onSave: (entry: GuestListDistributionEntry) => void;
  onCancel: () => void;
}

function GuestDistributionForm({
  entry,
  guestListAllocations,
  guestListDistributions,
  hasVIP,
  hasBackstage,
  hasGoldenCircle,
  onSave,
  onCancel,
}: GuestDistributionFormProps) {
  const [recipientType, setRecipientType] = useState<GuestListRecipientType>(entry?.recipientType || "Person");
  const [name, setName] = useState<string>(entry?.name || "");
  const [category, setCategory] = useState<GuestListCategory>(entry?.category || "Normal");
  const [quantity, setQuantity] = useState<number>(entry?.quantity || 0);
  const [notes, setNotes] = useState<string>(entry?.notes || "");
  const [status, setStatus] = useState<GuestListStatus>(entry?.status || "Reserved");

  // Calculate remaining capacity for selected category
  const getRemainingForCategory = (cat: GuestListCategory): number => {
    const categoryTotal = cat === "Normal" ? guestListAllocations.normal || 0 :
                         cat === "VIP" ? guestListAllocations.vip || 0 :
                         cat === "Backstage" ? guestListAllocations.backstage || 0 :
                         guestListAllocations.goldenCircle || 0;
    
    const allocated = guestListDistributions
      .filter(d => d.category === cat && d.id !== entry?.id)
      .reduce((sum, d) => sum + d.quantity, 0);
    
    return Math.max(0, categoryTotal - allocated);
  };

  const remaining = getRemainingForCategory(category);
  const maxQuantity = remaining;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || quantity <= 0 || quantity > maxQuantity) return;

    const newEntry: GuestListDistributionEntry = {
      id: entry?.id || `guest-dist-${Date.now()}`,
      recipientType,
      name: name.trim(),
      category,
      quantity,
      notes: notes.trim() || undefined,
      status,
    };

    onSave(newEntry);
  };

  return (
    <div className="px-4 py-4 border-b border-slate-800/70 bg-slate-900/30">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Recipient Type</label>
            <select
              value={recipientType}
              onChange={(e) => setRecipientType(e.target.value as GuestListRecipientType)}
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
            >
              <option value="Sponsor">Sponsor</option>
              <option value="Person">Person</option>
              <option value="Partner">Partner</option>
              <option value="Staff">Staff</option>
              <option value="Artist">Artist</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              placeholder="Enter recipient name"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Category *</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as GuestListCategory);
                setQuantity(0); // Reset quantity when category changes
              }}
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
            >
              <option value="Normal">Normal</option>
              {hasVIP && <option value="VIP">VIP</option>}
              {hasBackstage && <option value="Backstage">Backstage</option>}
              {hasGoldenCircle && <option value="Golden Circle">Golden Circle</option>}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Quantity * (max: {maxQuantity})
            </label>
            <input
              type="number"
              value={quantity || ""}
              onChange={(e) => {
                const val = e.target.value === "" ? 0 : parseInt(e.target.value);
                if (!isNaN(val) && val >= 0) {
                  setQuantity(Math.min(val, maxQuantity));
                }
              }}
              min="0"
              max={maxQuantity}
              required
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                quantity > maxQuantity
                  ? "border-red-500/70 bg-red-950/20 focus:border-red-500 focus:ring-red-500"
                  : "border-slate-800/70 bg-slate-900/60 focus:border-slate-700 focus:ring-slate-700"
              }`}
              placeholder="0"
            />
            {quantity > maxQuantity && (
              <p className="mt-1 text-xs text-red-400">
                ⚠️ Exceeds remaining capacity ({maxQuantity})
              </p>
            )}
            {maxQuantity === 0 && (
              <p className="mt-1 text-xs text-yellow-400">
                No remaining capacity for this category
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as GuestListStatus)}
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
            >
              <option value="Reserved">Reserved</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Used">Used</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
              placeholder="Additional notes..."
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim() || quantity <= 0 || quantity > maxQuantity}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {entry ? "Update" : "Add"} Allocation
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AddEventPage() {
  const router = useRouter();
  const [showSuccess, setShowSuccess] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  
  // Accordion state for form sections (all collapsed by default)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  
  // Sub-accordion states for Basic Information (all collapsed by default)
  const [isEventDetailsExpanded, setIsEventDetailsExpanded] = useState<boolean>(false);
  const [isDoorScheduleExpanded, setIsDoorScheduleExpanded] = useState<boolean>(false);
  const [isLocationExpanded, setIsLocationExpanded] = useState<boolean>(false);

  // Capacity Summary tab state
  const [capacitySummaryTab, setCapacitySummaryTab] = useState<"capacity" | "platforms" | "revenue">("capacity");
  
  // Expanded revenue category (only one at a time)
  const [expandedRevenueCategory, setExpandedRevenueCategory] = useState<string | null>(null);
  // Revenue breakdown expanded state (default: collapsed)
  const [isRevenueBreakdownExpanded, setIsRevenueBreakdownExpanded] = useState<boolean>(false);

  // Sub-accordion states for Ticketing (all collapsed by default)
  const [isCurrencyCapacityExpanded, setIsCurrencyCapacityExpanded] = useState<boolean>(false);
  const [isOptionalCategoriesExpanded, setIsOptionalCategoriesExpanded] = useState<boolean>(false);
  const [isCategoryCapacitiesExpanded, setIsCategoryCapacitiesExpanded] = useState<boolean>(false);
  
  // Sub-accordion states for Guest List
  const [isGuestListAllocationsExpanded, setIsGuestListAllocationsExpanded] = useState<boolean>(false);
  
  // Sub-accordion states for Ownership
  const [isEventManagerExpanded, setIsEventManagerExpanded] = useState<boolean>(false);
  const [isTicketManagerExpanded, setIsTicketManagerExpanded] = useState<boolean>(false);

  // Form state
  const [formData, setFormData] = useState({
    // Basic Info
    eventName: "",
    description: "",
    eventDurationType: "single-day" as "single-day" | "multi-day",
    // Single-day
    date: "",
    startTime: "",
    endTime: "",
    // Multi-day
    startDate: "",
    endDate: "",
    timezone: "Europe/Istanbul",
    // Door schedule (separate from event time)
    doorsOpen: "",
    doorsClose: "",
    // Venue
    venueName: "",
    city: "",
    country: "",

    // Platforms / Distribution
    platforms: {
      eventix: false,
      xceed: false,
      raOther: false,
    },


    // Ownership
    eventManager: "",
    ticketManager: "",
  });

  // Time Table state (inside Basic Information) - collapsed by default
  const [timeTableRooms, setTimeTableRooms] = useState<TimeTableRoom[]>([]);
  const [isTimeTableExpanded, setIsTimeTableExpanded] = useState<boolean>(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  // Auto-select first room when rooms are added
  useEffect(() => {
    if (timeTableRooms.length > 0 && selectedRoomId === null) {
      setSelectedRoomId(timeTableRooms[0].id);
    } else if (timeTableRooms.length === 0) {
      setSelectedRoomId(null);
    } else if (timeTableRooms.length === 1) {
      // If only one room, auto-select it
      setSelectedRoomId(timeTableRooms[0].id);
    }
  }, [timeTableRooms, selectedRoomId]);

  // Total Event Capacity (master number for paid tickets)
  const [totalEventCapacity, setTotalEventCapacity] = useState<number>(0);
  
  // Optional category toggle states (declared early to avoid TDZ errors)
  const [hasVIP, setHasVIP] = useState(false);
  const [hasBackstage, setHasBackstage] = useState(false);
  const [hasGoldenCircle, setHasGoldenCircle] = useState(false);
  const [hasGuestList, setHasGuestList] = useState(false);
  
  // Track previous total for auto-distribute logic
  const prevTotalRef = useRef<number>(0);

  // Auto-distribute Total Event Capacity when it's first set or significantly increased
  useEffect(() => {
    // Only auto-distribute when Total Event Capacity changes from 0 to positive, or increases significantly
    const wasZero = prevTotalRef.current === 0;
    const isNowPositive = totalEventCapacity > 0;
    const shouldAutoDistribute = wasZero && isNowPositive;
    
    if (shouldAutoDistribute) {
      const enabledCategories = [
        { key: "normal", enabled: true },
        { key: "vip", enabled: hasVIP },
        { key: "backstage", enabled: hasBackstage },
        { key: "goldenCircle", enabled: hasGoldenCircle },
      ].filter(cat => cat.enabled);

      // Only auto-distribute if all category capacities are 0 or empty
      const allEmpty = enabledCategories.every(cat => {
        const value = categoryCapacities[cat.key as keyof typeof categoryCapacities] || 0;
        return value === 0;
      });

      if (allEmpty && enabledCategories.length > 0) {
        if (enabledCategories.length === 1) {
          // Only Normal enabled: set it to total
          setCategoryCapacities(prev => ({
            ...prev,
            normal: totalEventCapacity,
          }));
        } else {
          // Multiple categories: split evenly (but ensure sum doesn't exceed total)
          const perCategory = Math.floor(totalEventCapacity / enabledCategories.length);
          const remainder = totalEventCapacity % enabledCategories.length;
          
          setCategoryCapacities(prev => {
            const newCapacities = { ...prev };
            enabledCategories.forEach((cat, index) => {
              const value = perCategory + (index === 0 ? remainder : 0);
              if (cat.key === "normal") {
                newCapacities.normal = value;
              } else if (cat.key === "vip") {
                newCapacities.vip = value;
              } else if (cat.key === "backstage") {
                newCapacities.backstage = value;
              } else if (cat.key === "goldenCircle") {
                newCapacities.goldenCircle = value;
              }
            });
            return newCapacities;
          });
        }
      }
    }
    
    prevTotalRef.current = totalEventCapacity;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalEventCapacity, hasVIP, hasBackstage, hasGoldenCircle]);

  // Category capacity state
  const [categoryCapacities, setCategoryCapacities] = useState<{
    normal: number;
    vip?: number;
    backstage?: number;
    goldenCircle?: number;
    guestList?: number;
  }>({
    normal: 0,
    vip: 0,
    backstage: 0,
    goldenCircle: 0,
    guestList: 0,
  });

  // Event currency state
  const [eventCurrency, setEventCurrency] = useState<"TRY" | "EUR" | "USD">("TRY");

  // Platform capacity allocations: platform -> category -> capacity
  const [platformCapacities, setPlatformCapacities] = useState<{
    [platform: string]: {
      normal?: number;
      vip?: number;
      backstage?: number;
      goldenCircle?: number;
    };
  }>({});

  // Expanded platform accordion (single-open: only one platform open at a time, or null)
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null);

  // Event status (Draft vs Published)
  const [eventStatus, setEventStatus] = useState<"draft" | "published">("draft");

  // Ticketing state - Release-based structure
  // Only "Normal" category created by default with ONE release
  const [ticketingCategories, setTicketingCategories] = useState<TicketCategory[]>(() => {
      // Create Normal category with only First Release
    // Use static IDs to avoid hydration mismatches
      const normalCategory: TicketCategory = {
      id: "category-normal-initial",
        categoryType: "Normal",
        releases: [
          {
          id: "release-first-initial",
            releaseType: "First Release",
            enabled: true,
            price: 0,
            capacity: 0,
            transitionLogic: "whichever-first",
          },
        ],
      };
      return [normalCategory];
  });

  // Optional category toggle states are declared above (before useEffect that uses them)
  const [guestListAllocations, setGuestListAllocations] = useState<{
    normal: number;
    vip?: number;
    backstage?: number;
    goldenCircle?: number;
  }>({
    normal: 0,
  });

  // Guest List Distribution (individual recipient allocations)
  const [guestListDistributions, setGuestListDistributions] = useState<GuestListDistributionEntry[]>([]);
  const [guestListDistributionSearch, setGuestListDistributionSearch] = useState<string>("");
  const [isAddingGuestDistribution, setIsAddingGuestDistribution] = useState<boolean>(false);
  const [editingGuestDistributionId, setEditingGuestDistributionId] = useState<string | null>(null);


  // All accordions collapsed by default - no auto-expand on mount

  // Event ID for autosave (persists across saves)
  const [eventId, setEventId] = useState<string | null>(null);
  const eventIdRef = useRef<string | null>(null);

  // Venue change warning state
  const [showVenueChangeWarning, setShowVenueChangeWarning] = useState(false);
  const [pendingVenueChange, setPendingVenueChange] = useState<string | null>(null);
  const previousVenueRef = useRef<string>("");

  // Event Health breakdown modal
  const [showHealthBreakdown, setShowHealthBreakdown] = useState(false);


  // Get full draft state for autosave
  const getDraft = useCallback((): EventDraft => {
    return {
      eventId: eventIdRef.current || undefined,
      formData,
      totalEventCapacity,
      categoryCapacities,
      ticketingCategories,
      timeTableRooms,
      platformCapacities,
      guestListAllocations,
      guestListDistributions,
      eventCurrency,
      hasVIP,
      hasBackstage,
      hasGoldenCircle,
      hasGuestList,
      lastModified: new Date().toISOString(),
      version: 1,
    };
  }, [
    formData,
    totalEventCapacity,
    categoryCapacities,
    ticketingCategories,
    timeTableRooms,
    platformCapacities,
    guestListAllocations,
    guestListDistributions,
    eventCurrency,
    hasVIP,
    hasBackstage,
    hasGoldenCircle,
    hasGuestList,
  ]);

  // Restore from draft
  const restoreFromDraft = useCallback((draft: EventDraft) => {
    if (draft.eventId) {
      eventIdRef.current = draft.eventId;
      setEventId(draft.eventId);
    }
    if (draft.formData) setFormData(draft.formData);
    if (draft.totalEventCapacity !== undefined) setTotalEventCapacity(draft.totalEventCapacity);
    if (draft.categoryCapacities) setCategoryCapacities(draft.categoryCapacities);
    if (draft.ticketingCategories) setTicketingCategories(draft.ticketingCategories);
    if (draft.timeTableRooms) setTimeTableRooms(draft.timeTableRooms);
    if (draft.platformCapacities) setPlatformCapacities(draft.platformCapacities);
    if (draft.guestListAllocations) setGuestListAllocations(draft.guestListAllocations);
    if (draft.guestListDistributions) setGuestListDistributions(draft.guestListDistributions);
    if (draft.eventCurrency) setEventCurrency(draft.eventCurrency as "TRY" | "EUR" | "USD");
    if (draft.hasVIP !== undefined) setHasVIP(draft.hasVIP);
    if (draft.hasBackstage !== undefined) setHasBackstage(draft.hasBackstage);
    if (draft.hasGoldenCircle !== undefined) setHasGoldenCircle(draft.hasGoldenCircle);
    if (draft.hasGuestList !== undefined) setHasGuestList(draft.hasGuestList);
  }, []);

  // Autosave hook
  const autosave = useAutosave({
    onSave: async (draft: EventDraft) => {
      // Save to backend (localStorage for now, replace with API call)
      const tempEventId = draft.eventId || `event-${Date.now()}`;
      eventIdRef.current = tempEventId;
      setEventId(tempEventId);

      const eventDate = draft.formData.eventDurationType === "single-day"
        ? draft.formData.date
        : draft.formData.startDate;

      const eventData = {
        id: tempEventId,
        name: draft.formData.eventName,
        date: eventDate || new Date().toISOString().split('T')[0],
        city: draft.formData.city,
        venue: draft.formData.venueName,
        status: "draft" as const,
        eventManagerUserId: draft.formData.eventManager,
        ticketManagerUserId: draft.formData.ticketManager,
      };

      // Save to localStorage (replace with API call)
      const existingEvents = localStorage.getItem("events");
      const events = existingEvents ? JSON.parse(existingEvents) : [];
      const existingIndex = events.findIndex((e: any) => e.id === tempEventId);
      if (existingIndex >= 0) {
        events[existingIndex] = eventData;
      } else {
        events.push(eventData);
      }
      localStorage.setItem("events", JSON.stringify(events));

      // Save ticketing data
      saveEventTicketing({
        eventId: tempEventId,
        categories: draft.ticketingCategories,
      });
    },
    getDraft,
    debounceMs: 2500,
    autoSaveEnabled: true,
  });

  // Restore draft hook
  const { showRestorePrompt, handleRestore, handleDiscard } = useRestoreDraft({
    onRestore: restoreFromDraft,
    onDiscard: () => {
      // Clear draft and start fresh
      localStorage.removeItem("event_draft_autosave");
    },
  });

  // Venue → Capacity & Curfew mapping
  useEffect(() => {
    if (formData.venueName && formData.venueName !== previousVenueRef.current) {
      const venueData = getVenueData(formData.venueName);
      if (venueData) {
        // If venue has capacity data and totalEventCapacity is 0 or less, suggest it
        if (totalEventCapacity <= 0 && venueData.maxCapacity > 0) {
          setTotalEventCapacity(venueData.maxCapacity);
        }
        
        // Set curfew (door close time) if not set
        if (!formData.doorsClose && venueData.curfewTime) {
          setFormData(prev => ({ ...prev, doorsClose: venueData.curfewTime }));
        }
        
        // Set default door open time if not set
        if (!formData.doorsOpen && venueData.defaultDoorOpen) {
          setFormData(prev => ({ ...prev, doorsOpen: venueData.defaultDoorOpen! }));
        }
        
        // Update city if venue has city data
        if (venueData.city && !formData.city) {
          setFormData(prev => ({ ...prev, city: venueData.city }));
        }
      }
      previousVenueRef.current = formData.venueName;
    }
  }, [formData.venueName, totalEventCapacity, formData.doorsClose, formData.doorsOpen, formData.city]);

  // Warn when changing venue if capacity/curfew will be updated
  const handleVenueChange = (newVenue: string) => {
    if (formData.venueName && formData.venueName !== newVenue && (totalEventCapacity > 0 || formData.doorsClose)) {
      setPendingVenueChange(newVenue);
      setShowVenueChangeWarning(true);
    } else {
      setFormData(prev => ({ ...prev, venueName: newVenue }));
    }
  };

  const confirmVenueChange = () => {
    if (pendingVenueChange) {
      setFormData(prev => ({ ...prev, venueName: pendingVenueChange }));
      setShowVenueChangeWarning(false);
      setPendingVenueChange(null);
    }
  };

  const cancelVenueChange = () => {
    setShowVenueChangeWarning(false);
    setPendingVenueChange(null);
  };

  // Mark form as dirty when any field changes (skip initial mount)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    autosave.markDirty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, totalEventCapacity, categoryCapacities, ticketingCategories, timeTableRooms, platformCapacities, guestListAllocations, guestListDistributions, eventCurrency, hasVIP, hasBackstage, hasGoldenCircle, hasGuestList]);


  const toggleCategoryExpanded = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const handleAddCategory = (categoryType: TicketCategoryType) => {
    const newCategory = createTicketCategory(categoryType);
    setTicketingCategories([...(ticketingCategories || []), newCategory]);
    setExpandedCategories(new Set([...expandedCategories, newCategory.id]));
  };

  const handleDeleteCategory = (categoryId: string) => {
    const category = (ticketingCategories || []).find((c) => c?.id === categoryId);
    if (category?.categoryType === "Normal") {
      alert("Normal category cannot be removed. It is required for all events.");
      return;
    }
    if ((ticketingCategories || []).length <= 1) {
      alert("At least one category is required.");
      return;
    }
    setTicketingCategories((ticketingCategories || []).filter((c) => c?.id !== categoryId));
    const newExpanded = new Set(expandedCategories);
    newExpanded.delete(categoryId);
    setExpandedCategories(newExpanded);
    // Update toggle states if VIP or Backstage is removed
    if (category?.categoryType === "VIP") {
      setHasVIP(false);
    } else if (category?.categoryType === "Backstage") {
      setHasBackstage(false);
    } else if (category?.id?.startsWith("category-golden-circle-")) {
      setHasGoldenCircle(false);
    }
  };

  // Handle VIP toggle
  const handleVIPToggle = (checked: boolean) => {
    if (checked) {
      // Add VIP category with only ONE release (First Release)
      const vipCategory: TicketCategory = {
        id: `category-${Date.now()}`,
        categoryType: "VIP",
        releases: [
          {
            id: `release-${Date.now()}`,
            releaseType: "First Release",
            enabled: true,
            price: 0,
            capacity: 0,
            transitionLogic: "whichever-first",
          },
        ],
      };
      setTicketingCategories([...(ticketingCategories || []), vipCategory]);
      setExpandedCategories(new Set([...expandedCategories, vipCategory.id]));
      setHasVIP(true);
    } else {
      // Remove VIP category with confirmation
      const vipCategory = ticketingCategories.find((c) => c.categoryType === "VIP");
      if (vipCategory) {
        if (confirm("Remove VIP category? All release configurations will be lost.")) {
          setTicketingCategories(ticketingCategories.filter((c) => c.id !== vipCategory.id));
          const newExpanded = new Set(expandedCategories);
          newExpanded.delete(vipCategory.id);
          setExpandedCategories(newExpanded);
          setHasVIP(false);
          // Clear VIP from Guest List allocations
          setGuestListAllocations({
            ...guestListAllocations,
            vip: undefined,
          });
        }
        // If cancelled, toggle stays checked (hasVIP remains true)
      }
    }
  };

  // Handle Backstage toggle
  const handleBackstageToggle = (checked: boolean) => {
    if (checked) {
      // Add Backstage category with only ONE release (First Release)
      const backstageCategory: TicketCategory = {
        id: `category-${Date.now()}`,
        categoryType: "Backstage",
        releases: [
          {
            id: `release-${Date.now()}`,
            releaseType: "First Release",
            enabled: true,
            price: 0,
            capacity: 0,
            transitionLogic: "whichever-first",
          },
        ],
      };
      setTicketingCategories([...(ticketingCategories || []), backstageCategory]);
      setExpandedCategories(new Set([...expandedCategories, backstageCategory.id]));
      setHasBackstage(true);
    } else {
      // Remove Backstage category with confirmation
      const backstageCategory = ticketingCategories.find((c) => c.categoryType === "Backstage");
      if (backstageCategory) {
        if (confirm("Remove Backstage category? All release configurations will be lost.")) {
          setTicketingCategories(ticketingCategories.filter((c) => c.id !== backstageCategory.id));
          const newExpanded = new Set(expandedCategories);
          newExpanded.delete(backstageCategory.id);
          setExpandedCategories(newExpanded);
          setHasBackstage(false);
          // Clear Backstage from Guest List allocations
          setGuestListAllocations({
            ...guestListAllocations,
            backstage: undefined,
          });
        }
        // If cancelled, toggle stays checked (hasBackstage remains true)
      }
    }
  };

  // Handle Golden Circle toggle
  const handleGoldenCircleToggle = (checked: boolean) => {
    if (checked) {
      // Add Golden Circle category with only ONE release (First Release)
      const goldenCircleCategory: TicketCategory = {
        id: `category-golden-circle-${Date.now()}`,
        categoryType: "Table", // Using "Table" type for Golden Circle
        releases: [
          {
            id: `release-${Date.now()}`,
            releaseType: "First Release",
            enabled: true,
            price: 0,
            capacity: 0,
            transitionLogic: "whichever-first",
          },
        ],
      };
      setTicketingCategories([...(ticketingCategories || []), goldenCircleCategory]);
      setExpandedCategories(new Set([...expandedCategories, goldenCircleCategory.id]));
      setHasGoldenCircle(true);
    } else {
      // Remove Golden Circle category with confirmation
      const goldenCircleCategory = ticketingCategories.find((c) => c.id.startsWith("category-golden-circle-"));
      if (goldenCircleCategory) {
        if (confirm("Remove Golden Circle category? All release configurations will be lost.")) {
          setTicketingCategories(ticketingCategories.filter((c) => c.id !== goldenCircleCategory.id));
          const newExpanded = new Set(expandedCategories);
          newExpanded.delete(goldenCircleCategory.id);
          setExpandedCategories(newExpanded);
          setHasGoldenCircle(false);
          // Clear Golden Circle from Guest List allocations
          setGuestListAllocations({
            ...guestListAllocations,
            goldenCircle: undefined,
          });
        }
      }
    }
  };

  // Handle Guest List toggle
  const handleGuestListToggle = (checked: boolean) => {
    setHasGuestList(checked);
    if (!checked) {
      // Clear Guest List capacity and allocations when disabled
      setCategoryCapacities(prev => ({
        ...prev,
        guestList: 0,
      }));
      setGuestListAllocations({ normal: 0 });
    }
  };

  const handleAddRelease = (categoryId: string) => {
    const category = ticketingCategories.find((c) => c?.id === categoryId);
    if (!category) return;

    // Ensure releases array exists
    if (!category.releases || !Array.isArray(category.releases)) {
      return;
    }

    // Determine next release type based on existing releases
    const existingReleaseTypes = category.releases.map((r) => r?.releaseType).filter(Boolean);
    let nextReleaseType: TicketRelease["releaseType"] = "Second Release";
    
    // Find the next logical release type
    const releaseIndex = RELEASE_ORDER.findIndex(
      (rt) => !existingReleaseTypes.includes(rt)
    );
    if (releaseIndex !== -1) {
      nextReleaseType = RELEASE_ORDER[releaseIndex];
    } else {
      // If all standard releases exist, default to next in sequence
      const lastRelease = category.releases[category.releases.length - 1];
      if (lastRelease?.releaseType) {
        const lastIndex = RELEASE_ORDER.indexOf(lastRelease.releaseType);
        if (lastIndex < RELEASE_ORDER.length - 1) {
          nextReleaseType = RELEASE_ORDER[lastIndex + 1];
        } else {
          nextReleaseType = "Final Release"; // Fallback
        }
      }
    }

    const newRelease: TicketRelease = {
      id: `release-${Date.now()}`,
      releaseType: nextReleaseType,
      enabled: true,
      price: 0,
      capacity: 0,
      transitionLogic: "whichever-first",
    };
    
    setTicketingCategories(
      (ticketingCategories || []).map((cat) => {
        if (cat?.id !== categoryId) return cat;
        return {
          ...cat,
          releases: [...(cat.releases || []), newRelease], // Append to end (creation order)
        };
      })
    );
  };

  const handleDeleteRelease = (categoryId: string, releaseId: string) => {
    setTicketingCategories(
      (ticketingCategories || []).map((cat) => {
        if (cat?.id !== categoryId) return cat;
        return {
          ...cat,
          releases: (cat.releases || []).filter((r) => r?.id !== releaseId),
        };
      })
    );
  };

  // Calculate total allocated capacity for a category
  const getCategoryAllocatedCapacity = (category: TicketCategory): number => {
    if (!category || !category.releases || !Array.isArray(category.releases)) {
      return 0;
    }
    return category.releases.reduce((sum, rel) => sum + (rel?.capacity || 0), 0);
  };

  // Get sellable capacity for a category (just categoryCapacity - no guestlist on create page)
  const getCategorySellableCapacity = (category: TicketCategory): number => {
    if (!category || !categoryCapacities) {
      return 0;
    }
    const categoryCapacity = 
      category.categoryType === "Normal" ? (categoryCapacities.normal || 0) :
      category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
      category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
      category.id?.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
      0;
    return categoryCapacity;
  };

  // Get remaining sellable capacity for releases (sellableCapacity - allocated releases)
  const getCategoryRemainingCapacity = (category: TicketCategory): number => {
    const sellableCapacity = getCategorySellableCapacity(category);
    const allocated = getCategoryAllocatedCapacity(category);
    return Math.max(0, sellableCapacity - allocated);
  };

  // Validate release capacity update
  // Releases must not exceed category capacity
  const validateReleaseCapacity = (
    category: TicketCategory,
    releaseId: string,
    newCapacity: number
  ): { valid: boolean; error?: string } => {
    const categoryCapacity = 
      category.categoryType === "Normal" ? categoryCapacities.normal :
      category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
      category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
      category.id.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
      0;

    if (categoryCapacity === 0 || categoryCapacity === undefined) {
      const categoryName = 
        category.categoryType === "Normal" ? "Normal" :
        category.categoryType === "VIP" ? "VIP" :
        category.categoryType === "Backstage" ? "Backstage" :
        category.id.startsWith("category-golden-circle-") ? "Golden Circle" :
        "this category";
      return { valid: false, error: `Please set ${categoryName} category capacity first. Release capacity cannot be set when category capacity is 0.` };
    }

    if (!category.releases || !Array.isArray(category.releases)) {
      return { valid: false, error: "Category has no releases" };
    }
    const currentRelease = category.releases.find((r) => r?.id === releaseId);
    const otherReleasesTotal = category.releases
      .filter((r) => r?.id !== releaseId)
      .reduce((sum, r) => sum + (r?.capacity || 0), 0);
    
    const totalWithNew = otherReleasesTotal + newCapacity;
    
    // Validate against category capacity
    if (totalWithNew > categoryCapacity) {
      const remaining = categoryCapacity - otherReleasesTotal;
      const categoryName = 
        category.categoryType === "Normal" ? "Normal" :
        category.categoryType === "VIP" ? "VIP" :
        category.categoryType === "Backstage" ? "Backstage" :
        category.id.startsWith("category-golden-circle-") ? "Golden Circle" :
        "this category";
      return {
        valid: false,
        error: `Release capacity exceeds remaining category capacity for ${categoryName}. Maximum allowed: ${remaining} tickets (${categoryCapacity} total - ${otherReleasesTotal} other releases)`,
      };
    }

    return { valid: true };
  };

  const handleUpdateRelease = (
    categoryId: string,
    releaseId: string,
    updates: Partial<TicketRelease>
  ) => {
    setTicketingCategories(
      (ticketingCategories || []).map((cat) => {
        if (cat?.id !== categoryId) return cat;
        
        // Validate capacity if being updated
        if (updates.capacity !== undefined) {
          const validation = validateReleaseCapacity(cat, releaseId, updates.capacity);
          if (!validation.valid) {
            alert(validation.error);
            return cat; // Don't update if invalid
          }
        }
        
        return {
          ...cat,
          releases: (cat.releases || []).map((rel) => {
            if (rel?.id !== releaseId) return rel;
            return { ...rel, ...updates };
          }),
        };
      })
    );
  };

  // Calculate total paid capacity across all categories (sellable only, excludes Guest List)
  const getTotalPaidCapacity = (): number => {
    let total = categoryCapacities.normal || 0;
    if (hasVIP && categoryCapacities.vip) {
      total += categoryCapacities.vip;
    }
    if (hasBackstage && categoryCapacities.backstage) {
      total += categoryCapacities.backstage;
    }
    if (hasGoldenCircle && categoryCapacities.goldenCircle) {
      total += categoryCapacities.goldenCircle;
    }
    return total;
  };

  // Calculate total capacity including Guest List (for validation against Total Event Capacity)
  const getTotalCategoryCapacity = (): number => {
    let total = getTotalPaidCapacity();
    if (hasGuestList && categoryCapacities.guestList) {
      total += categoryCapacities.guestList;
    }
    return total;
  };

  // Calculate max allowed value for a specific category input (prevents overflow)
  const getMaxCapacityForCategory = (categoryKey: keyof typeof categoryCapacities): number => {
    const currentValue = categoryCapacities[categoryKey] || 0;
    const otherCategoriesSum = getTotalCategoryCapacity() - currentValue;
    return Math.max(0, totalEventCapacity - otherCategoriesSum);
  };

  // Calculate allocated paid capacity (sum of all release capacities)
  const getTotalAllocatedPaidCapacity = (): number => {
    return (ticketingCategories || []).reduce((sum, category) => {
      return sum + getCategoryAllocatedCapacity(category);
    }, 0);
  };


  // Validate all categories before submission
  const validateTicketingCapacities = (): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    // Check Total Event Capacity
    if (totalEventCapacity <= 0) {
      errors.push("Total Event Capacity is required and must be greater than 0");
    }

    // Validate that category capacities sum exactly equals Total Event Capacity
    // Category capacities (Normal, VIP, Backstage, etc.) should sum to Total Event Capacity
    // Guest List is allocated within categories, not as a separate capacity
    let sumOfCategoryCapacities = getTotalPaidCapacity();
    if (hasGuestList && categoryCapacities.guestList) {
      sumOfCategoryCapacities += categoryCapacities.guestList;
    }
    if (totalEventCapacity > 0 && sumOfCategoryCapacities > totalEventCapacity) {
      errors.push(`Category capacities sum () exceeds Total Event Capacity (). Please reduce category capacities.`);
    }
    
    // Validate Guest ≤ category capacity and Paid + Guest = category total
    // Normal category
    const normalPaid = categoryCapacities.normal || 0;
    const normalGuest = guestListAllocations.normal || 0;
    if (normalGuest > normalPaid) {
      errors.push(`Normal category: Guest allocation (${normalGuest}) exceeds paid capacity (${normalPaid})`);
    }
    
    // VIP category
      if (hasVIP) {
      const vipPaid = categoryCapacities.vip || 0;
      const vipGuest = guestListAllocations.vip || 0;
      if (vipGuest > vipPaid) {
        errors.push(`VIP category: Guest allocation (${vipGuest}) exceeds paid capacity (${vipPaid})`);
      }
    }
    
    // Backstage category
      if (hasBackstage) {
      const backstagePaid = categoryCapacities.backstage || 0;
      const backstageGuest = guestListAllocations.backstage || 0;
      if (backstageGuest > backstagePaid) {
        errors.push(`Backstage category: Guest allocation (${backstageGuest}) exceeds paid capacity (${backstagePaid})`);
      }
    }
    
    // Golden Circle category
      if (hasGoldenCircle) {
      const goldenCirclePaid = categoryCapacities.goldenCircle || 0;
      const goldenCircleGuest = guestListAllocations.goldenCircle || 0;
      if (goldenCircleGuest > goldenCirclePaid) {
        errors.push(`Golden Circle category: Guest allocation (${goldenCircleGuest}) exceeds paid capacity (${goldenCirclePaid})`);
      }
    }

    // Check Normal category
    if (categoryCapacities.normal <= 0) {
      errors.push("Normal category capacity is required");
    } else {
      const normalCategory = ticketingCategories.find((c) => c.categoryType === "Normal");
      if (normalCategory) {
        const allocated = getCategoryAllocatedCapacity(normalCategory);
        // Validate: Release capacities <= CategoryCapacity
        if (allocated > categoryCapacities.normal) {
          errors.push(`Normal category: Release capacities (${allocated}) exceed category capacity (${categoryCapacities.normal})`);
        }
      }
    }

    // Check VIP category if enabled
    if (hasVIP) {
      if (!categoryCapacities.vip || categoryCapacities.vip <= 0) {
        errors.push("VIP category capacity is required when VIP is enabled");
      } else {
        const vipCategory = ticketingCategories.find((c) => c.categoryType === "VIP");
        if (vipCategory) {
          const allocated = getCategoryAllocatedCapacity(vipCategory);
          if (allocated > categoryCapacities.vip) {
            errors.push(`VIP category: Release capacities (${allocated}) exceed category capacity (${categoryCapacities.vip})`);
          }
        }
      }
    }

    // Check Backstage category if enabled
    if (hasBackstage) {
      if (!categoryCapacities.backstage || categoryCapacities.backstage <= 0) {
        errors.push("Backstage category capacity is required when Backstage is enabled");
      } else {
        const backstageCategory = ticketingCategories.find((c) => c.categoryType === "Backstage");
        if (backstageCategory) {
          const allocated = getCategoryAllocatedCapacity(backstageCategory);
          // Validate: Release capacities <= CategoryCapacity
          if (allocated > categoryCapacities.backstage) {
            errors.push(`Backstage category: Release capacities (${allocated}) exceed category capacity (${categoryCapacities.backstage})`);
          }
        }
      }
    }

    // Check Golden Circle category if enabled
    if (hasGoldenCircle) {
      if (!categoryCapacities.goldenCircle || categoryCapacities.goldenCircle <= 0) {
        errors.push("Golden Circle category capacity is required when Golden Circle is enabled");
      } else {
        const goldenCircleCategory = ticketingCategories.find((c) => c.id.startsWith("category-golden-circle-"));
        if (goldenCircleCategory) {
          const allocated = getCategoryAllocatedCapacity(goldenCircleCategory);
          // Validate: Release capacities <= CategoryCapacity
          if (allocated > categoryCapacities.goldenCircle) {
            errors.push(`Golden Circle category: Release capacities (${allocated}) exceed category capacity (${categoryCapacities.goldenCircle})`);
          }
        }
      }
    }

    // Validate Guest List allocations if enabled
    if (hasGuestList) {
      const guestListTotal = categoryCapacities.guestList || 0;
      const allocated = 
        (guestListAllocations.normal || 0) +
        (guestListAllocations.vip || 0) +
        (guestListAllocations.backstage || 0) +
        (guestListAllocations.goldenCircle || 0);
      
      if (guestListTotal > 0 && allocated > guestListTotal) {
        errors.push(`Guest List allocations (${allocated}) exceed Guest List Capacity (${guestListTotal})`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  };

  const parseTimeToMinutes = (time: string): number | null => {
    if (!time) return null;
    const [h, m] = time.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };

  const getDoorRange = () => {
    // Door Schedule is the single source of truth for door times
    return {
      open: formData.doorsOpen || "",
      close: formData.doorsClose || "",
    };
  };

  const getTimeTableWarnings = (): string[] => {
    const warnings: string[] = [];
    const allSlots = timeTableRooms.flatMap((room) => room.slots);
    if (!allSlots.length) return warnings;

    const { open, close } = getDoorRange();
    const openMin = parseTimeToMinutes(open);
    const rawCloseMin = parseTimeToMinutes(close);

    // Normalize door range to allow crossing midnight (e.g. 22:00 → 04:00 next day)
    const closeMin =
      openMin != null && rawCloseMin != null && rawCloseMin <= openMin
        ? rawCloseMin + 24 * 60
        : rawCloseMin;

    // Door range warnings
    if (openMin == null || closeMin == null) {
      warnings.push("Door schedule is incomplete; Time Table slots may be invalid.");
    }

    // Validate per-room (overlaps only checked within same room)
    // Check if door range crosses midnight (overnight event)
    const isOvernight = openMin != null && rawCloseMin != null && rawCloseMin <= openMin;

    timeTableRooms.forEach((room) => {
      const slotsWithMinutes = room.slots.map((slot) => {
        const startMin = parseTimeToMinutes(slot.startTime);
        const rawEndMin = parseTimeToMinutes(slot.endTime);
        
        // Normalize slot times for overnight events
        let normalizedStartMin = startMin;
        let normalizedEndMin = rawEndMin;

        if (isOvernight && openMin != null) {
          // For overnight events, normalize slot times relative to door open
          // Any time < doorOpen is treated as next-day (add 24*60 minutes)
          if (startMin != null && startMin < openMin) {
            normalizedStartMin = startMin + 24 * 60;
          }
          if (rawEndMin != null && rawEndMin < openMin) {
            normalizedEndMin = rawEndMin + 24 * 60;
          }
          // Also handle case where end time is earlier than start time (slot crosses midnight)
          if (normalizedStartMin != null && normalizedEndMin != null && normalizedEndMin <= normalizedStartMin) {
            normalizedEndMin = normalizedEndMin + 24 * 60;
          }
        } else {
          // For same-day events, handle slot crossing midnight
          if (startMin != null && rawEndMin != null && rawEndMin <= startMin) {
            normalizedEndMin = rawEndMin + 24 * 60;
          }
        }

        return {
          ...slot,
          roomName: room.name,
          startMin: normalizedStartMin,
          endMin: normalizedEndMin,
        };
      });

      // Per-slot validations (using normalized times)
      slotsWithMinutes.forEach((slot, index) => {
        if (slot.startMin == null || slot.endMin == null) {
          warnings.push(`${room.name}: Slot ${index + 1}: start or end time is invalid.`);
          return;
        }
        // Compare normalized slot times with normalized door times
        if (openMin != null && slot.startMin < openMin) {
          warnings.push(`${room.name}: Slot ${index + 1}: start time is before doors open.`);
        }
        if (closeMin != null && slot.endMin > closeMin) {
          warnings.push(`${room.name}: Slot ${index + 1}: end time is after doors close.`);
        }
      });

      // Overlap detection (per-room only)
      const sorted = [...slotsWithMinutes].sort((a, b) => {
        const aStart = a.startMin ?? 0;
        const bStart = b.startMin ?? 0;
        return aStart - bStart;
      });

      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        if (prev.startMin != null && prev.endMin != null && curr.startMin != null && curr.endMin != null) {
          if (curr.startMin < prev.endMin) {
            warnings.push(
              `${room.name}: Slots "${prev.artistName || `Slot ${i}`}" and "${curr.artistName || `Slot ${i + 1}`}" overlap.`
            );
          }
        }
      }
    });

    return warnings;
  };

  // Validate required fields for publishing
  const validateForPublish = (): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    // Basic info validation
    if (!formData.eventName.trim()) {
      errors.push("Event name is required");
    }
    if (!formData.venueName.trim()) {
      errors.push("Venue name is required");
    }
    if (!formData.city.trim()) {
      errors.push("City is required");
    }
    if (!formData.country.trim()) {
      errors.push("Country is required");
    }
    if (!formData.timezone) {
      errors.push("Timezone is required");
    }

    if (formData.eventDurationType === "single-day") {
      if (!formData.date) {
        errors.push("Event date is required for single-day events");
      }
      if (!formData.startTime) {
        errors.push("Start time is required for single-day events");
      }
      if (!formData.endTime) {
        errors.push("End time is required for single-day events");
      }
    } else {
      if (!formData.startDate) {
        errors.push("Start date is required for multi-day events");
      }
      if (!formData.endDate) {
        errors.push("End date is required for multi-day events");
      }
      // Door times are managed in Door Schedule section (single source of truth)
    }

    // Ticketing validation
    if (categoryCapacities.normal <= 0) {
      errors.push("Normal category capacity is required");
    }

    const normalCategory = ticketingCategories.find((c) => c.categoryType === "Normal");
    if (!normalCategory || normalCategory.releases.length === 0) {
      errors.push("At least one release is required for Normal category");
    }

    // Capacity validation
    const capacityValidation = validateTicketingCapacities();
    if (!capacityValidation.valid) {
      errors.push(...capacityValidation.errors);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  };

  // Calculate Event Health Score (0-100%) with detailed breakdown
  const eventHealth = useMemo(() => {
    const blockingErrors: Array<{ message: string; section: string; fieldId?: string }> = [];
    const warnings: Array<{ message: string; section: string; fieldId?: string }> = [];
    const missingItems: Array<{ message: string; section: string; fieldId?: string }> = [];
    
    // Track section completion (using same logic as getSectionStatus)
    let completedSections = 0;
    const totalSections = 5; // Basic, Ticketing, Guest List, Platforms, Ownership

    // Basic Information - use same validation as getSectionStatus
    const hasCore =
      !!formData.eventName &&
      !!formData.venueName &&
      !!formData.city &&
      !!formData.country &&
      !!formData.timezone;

    if (!hasCore) {
      if (!formData.eventName.trim()) {
        blockingErrors.push({ message: "Event name is required", section: "Basic Information", fieldId: "event-name" });
        missingItems.push({ message: "Event Name", section: "Basic Information", fieldId: "event-name" });
      }
      if (!formData.venueName.trim()) {
        blockingErrors.push({ message: "Venue name is required", section: "Basic Information", fieldId: "venue-name" });
        missingItems.push({ message: "Venue Name", section: "Basic Information", fieldId: "venue-name" });
      }
      if (!formData.city.trim()) {
        blockingErrors.push({ message: "City is required", section: "Basic Information", fieldId: "city" });
        missingItems.push({ message: "City", section: "Basic Information", fieldId: "city" });
      }
      if (!formData.country.trim()) {
        blockingErrors.push({ message: "Country is required", section: "Basic Information", fieldId: "country" });
        missingItems.push({ message: "Country", section: "Basic Information", fieldId: "country" });
      }
      if (!formData.timezone) {
        blockingErrors.push({ message: "Timezone is required", section: "Basic Information", fieldId: "timezone" });
        missingItems.push({ message: "Timezone", section: "Basic Information", fieldId: "timezone" });
      }
    }

    let hasBasicDates = false;
    if (formData.eventDurationType === "single-day") {
      hasBasicDates = !!formData.date && !!formData.startTime && !!formData.endTime;
      if (!hasBasicDates) {
        if (!formData.date) {
          blockingErrors.push({ message: "Event date is required", section: "Basic Information", fieldId: "event-date" });
          missingItems.push({ message: "Event Date", section: "Basic Information", fieldId: "event-date" });
        }
        if (!formData.startTime) {
          blockingErrors.push({ message: "Start time is required", section: "Basic Information", fieldId: "start-time" });
          missingItems.push({ message: "Start Time", section: "Basic Information", fieldId: "start-time" });
        }
        if (!formData.endTime) {
          blockingErrors.push({ message: "End time is required", section: "Basic Information", fieldId: "end-time" });
          missingItems.push({ message: "End Time", section: "Basic Information", fieldId: "end-time" });
        }
      }
    } else {
      hasBasicDates = !!formData.startDate && !!formData.endDate;
      if (!hasBasicDates) {
        if (!formData.startDate) {
          blockingErrors.push({ message: "Start date is required", section: "Basic Information", fieldId: "start-date" });
          missingItems.push({ message: "Start Date", section: "Basic Information", fieldId: "start-date" });
        }
        if (!formData.endDate) {
          blockingErrors.push({ message: "End date is required", section: "Basic Information", fieldId: "end-date" });
          missingItems.push({ message: "End Date", section: "Basic Information", fieldId: "end-date" });
        }
      }
    }

    // Door Schedule (optional but recommended)
    if (!formData.doorsOpen || !formData.doorsClose) {
      warnings.push({ message: "Door schedule is incomplete", section: "Basic Information", fieldId: "door-schedule" });
      if (!formData.doorsOpen) {
        missingItems.push({ message: "Door Opens At", section: "Basic Information", fieldId: "doors-open" });
      }
      if (!formData.doorsClose) {
        missingItems.push({ message: "Door Closes At", section: "Basic Information", fieldId: "doors-close" });
      }
    }

    // Basic Information is complete if core + dates are filled
    if (hasCore && hasBasicDates) {
      completedSections++;
    }

    // Ticketing - use same validation as getSectionStatus
    const ticketingComplete = totalEventCapacity > 0 && 
      categoryCapacities.normal > 0 && 
      (ticketingCategories || []).some(c => c?.categoryType === "Normal" && c?.releases?.length > 0);
    
    if (!ticketingComplete) {
      if (totalEventCapacity <= 0) {
        blockingErrors.push({ message: "Total Event Capacity is required", section: "Ticketing", fieldId: "total-event-capacity" });
        missingItems.push({ message: "Total Event Capacity", section: "Ticketing", fieldId: "total-event-capacity" });
      }
      if (categoryCapacities.normal <= 0) {
        blockingErrors.push({ message: "Normal category capacity is required", section: "Ticketing", fieldId: "normal-capacity" });
        missingItems.push({ message: "Normal Category Capacity", section: "Ticketing", fieldId: "normal-capacity" });
      }
      const normalCategory = ticketingCategories.find((c) => c.categoryType === "Normal");
      if (!normalCategory || normalCategory.releases.length === 0) {
        blockingErrors.push({ message: "At least one release is required for Normal category", section: "Ticketing", fieldId: "normal-releases" });
        missingItems.push({ message: "Normal Category Releases", section: "Ticketing", fieldId: "normal-releases" });
      }
    } else {
      // Check capacity validation
      const sumOfCategoryCapacities = getTotalCategoryCapacity();
      if (sumOfCategoryCapacities > totalEventCapacity) {
        blockingErrors.push({ message: `Category capacities (${sumOfCategoryCapacities}) exceed Total Event Capacity (${totalEventCapacity})`, section: "Ticketing", fieldId: "category-capacities" });
        missingItems.push({ message: "Category Capacities (exceeds total)", section: "Ticketing", fieldId: "category-capacities" });
      } else {
        // Check if releases have prices and capacities
        const hasReleases = (ticketingCategories || []).some(c => 
          c?.releases?.some(r => r?.price > 0 && r?.capacity > 0)
        );
        if (!hasReleases) {
          warnings.push({ message: "Releases should have prices and capacities set", section: "Ticketing", fieldId: "release-prices" });
          missingItems.push({ message: "Release Prices & Capacities", section: "Ticketing", fieldId: "release-prices" });
        } else {
          completedSections++;
        }
      }
    }

    // Guest List (optional but check if enabled)
    if (hasGuestList) {
      const guestListTotal = categoryCapacities.guestList || 0;
      if (guestListTotal <= 0) {
        warnings.push({ message: "Guest List capacity is set but not allocated", section: "Guest List", fieldId: "guest-list-capacity" });
        missingItems.push({ message: "Guest List Capacity", section: "Guest List", fieldId: "guest-list-capacity" });
      } else {
        const allocated = 
          (guestListAllocations.normal || 0) +
          (guestListAllocations.vip || 0) +
          (guestListAllocations.backstage || 0) +
          (guestListAllocations.goldenCircle || 0);
        if (allocated !== guestListTotal) {
          warnings.push({ message: `Guest List allocations (${allocated}) don't match total (${guestListTotal})`, section: "Guest List", fieldId: "guest-list-allocations" });
          missingItems.push({ message: "Guest List Allocations", section: "Guest List", fieldId: "guest-list-allocations" });
        } else {
          completedSections++;
        }
      }
    }

    // Platforms (optional)
    const hasPlatform = formData.platforms.eventix || formData.platforms.xceed || formData.platforms.raOther;
    if (hasPlatform) {
      const hasAllocations = Object.keys(platformCapacities).length > 0;
      if (!hasAllocations) {
        warnings.push({ message: "Platforms selected but no capacity allocated", section: "Platforms / Distribution", fieldId: "platform-allocations" });
        missingItems.push({ message: "Platform Capacity Allocations", section: "Platforms / Distribution", fieldId: "platform-allocations" });
      } else {
        completedSections++;
      }
    }

    // Ownership - use same validation as getSectionStatus (either manager is sufficient for "completed" but both required for 100%)
    const hasOwnership = formData.eventManager || formData.ticketManager;
    if (!formData.eventManager) {
      blockingErrors.push({ message: "Event Manager is required", section: "Ownership", fieldId: "event-manager" });
      missingItems.push({ message: "Event Manager", section: "Ownership", fieldId: "event-manager" });
    }
    if (!formData.ticketManager) {
      blockingErrors.push({ message: "Ticket Manager is required", section: "Ownership", fieldId: "ticket-manager" });
      missingItems.push({ message: "Ticket Manager", section: "Ownership", fieldId: "ticket-manager" });
    }
    if (formData.eventManager && formData.ticketManager) {
      completedSections++;
    }

    // Time Table warnings
    const timeTableWarnings = getTimeTableWarnings();
    timeTableWarnings.forEach(warning => {
      warnings.push({ message: warning, section: "Basic Information", fieldId: "time-table" });
    });

    // Track recommended/optional improvements
    const recommendedItems: Array<{ message: string; section: string; fieldId?: string }> = [];
    let recommendedScore = 0;
    const maxRecommendedScore = 20; // 20% for optional fields

    // Optional: Door Schedule (2 points)
    if (formData.doorsOpen && formData.doorsClose) {
      recommendedScore += 2;
    } else {
      if (!formData.doorsOpen) {
        recommendedItems.push({ message: "Door Opens At", section: "Basic Information", fieldId: "doors-open" });
      }
      if (!formData.doorsClose) {
        recommendedItems.push({ message: "Door Closes At", section: "Basic Information", fieldId: "doors-close" });
      }
    }

    // Optional: Description (2 points)
    if (formData.description && formData.description.trim().length > 10) {
      recommendedScore += 2;
    } else {
      recommendedItems.push({ message: "Event Description", section: "Basic Information", fieldId: "description" });
    }

    // Optional: Time Table (3 points if has slots)
    if (timeTableRooms.some(room => room.slots.length > 0)) {
      recommendedScore += 3;
    } else {
      recommendedItems.push({ message: "Time Table (Artist Schedule)", section: "Basic Information", fieldId: "time-table" });
    }

    // Optional: Additional Categories (3 points for VIP/Backstage/Golden Circle)
    let additionalCategories = 0;
    if (hasVIP) additionalCategories++;
    if (hasBackstage) additionalCategories++;
    if (hasGoldenCircle) additionalCategories++;
    recommendedScore += Math.min(additionalCategories, 3); // Max 3 points
    // Only suggest if no additional categories are added
    if (additionalCategories === 0) {
      recommendedItems.push({ message: "Consider adding VIP, Backstage, or Golden Circle categories", section: "Ticketing", fieldId: "additional-categories" });
    }

    // Optional: Guest List (if enabled, 3 points)
    if (hasGuestList) {
      const guestListTotal = categoryCapacities.guestList || 0;
      const allocated = 
        (guestListAllocations.normal || 0) +
        (guestListAllocations.vip || 0) +
        (guestListAllocations.backstage || 0) +
        (guestListAllocations.goldenCircle || 0);
      if (guestListTotal > 0 && allocated === guestListTotal) {
        recommendedScore += 3;
      }
    }

    // Optional: Platforms (if enabled, 2 points)
    const hasPlatformSelected = formData.platforms.eventix || formData.platforms.xceed || formData.platforms.raOther;
    if (hasPlatformSelected) {
      const hasAllocations = Object.keys(platformCapacities).length > 0;
      if (hasAllocations) {
        recommendedScore += 2;
      }
    }

    // Optional: Release prices and capacities fully set (3 points)
    const allReleasesHavePrices = (ticketingCategories || []).every(c => 
      c?.releases?.every(r => r?.price > 0 && r?.capacity > 0)
    );
    if (allReleasesHavePrices && ticketingCategories.length > 0) {
      recommendedScore += 3;
    } else {
      recommendedItems.push({ message: "Ensure all releases have prices and capacities set", section: "Ticketing", fieldId: "release-prices" });
    }

    // Cap recommended score at max
    recommendedScore = Math.min(recommendedScore, maxRecommendedScore);

    // Calculate required completion score (80% max)
    const requiredScore = (completedSections / totalSections) * 80;
    const errorPenalty = Math.min(blockingErrors.length * 5, 30); // Max 30% penalty
    const warningPenalty = Math.min(warnings.length * 1, 10); // Max 10% penalty
    const requiredFinal = Math.max(0, Math.min(80, requiredScore - errorPenalty - warningPenalty));

    // Total score = required + recommended
    const score = Math.round(requiredFinal + recommendedScore);

    // Determine status
    let status: "ready" | "warning" | "error" = "ready";
    if (blockingErrors.length > 0) {
      status = "error";
    } else if (warnings.length > 0 || requiredFinal < 80) {
      status = "warning";
    }

    // Group missing items by section (separate required vs recommended)
    const requiredMissingBySection = missingItems.reduce((acc, item) => {
      if (!acc[item.section]) acc[item.section] = [];
      acc[item.section].push(item);
      return acc;
    }, {} as Record<string, typeof missingItems>);

    const recommendedMissingBySection = recommendedItems.reduce((acc, item) => {
      if (!acc[item.section]) acc[item.section] = [];
      acc[item.section].push(item);
      return acc;
    }, {} as Record<string, typeof recommendedItems>);

    return {
      score: Math.round(score),
      status,
      blockingErrors,
      warnings,
      missingItems,
      missingBySection: requiredMissingBySection,
      completedSections,
      totalSections,
      // Required vs Recommended breakdown
      requiredScore: Math.round(requiredFinal),
      recommendedScore: Math.round(recommendedScore),
      recommendedItems,
      recommendedMissingBySection,
      isPublishReady: blockingErrors.length === 0 && requiredFinal >= 80,
    };
  }, [
      formData,
    totalEventCapacity,
      categoryCapacities,
      ticketingCategories,
    hasGuestList,
    guestListAllocations,
    platformCapacities,
    timeTableRooms,
  ]);

  // Handle Esc key to close health breakdown modal
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showHealthBreakdown) {
        setShowHealthBreakdown(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [showHealthBreakdown]);

  // Scroll to a specific field by fieldId
  const scrollToField = (fieldId: string) => {
    const element = document.getElementById(fieldId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.focus();
      // Highlight the field briefly
      element.classList.add("ring-2", "ring-blue-500");
      setTimeout(() => {
        element.classList.remove("ring-2", "ring-blue-500");
      }, 2000);
    } else {
      // If field not found, try to find the section and expand it
      const sectionMap: Record<string, { sectionId: string; subAccordion?: string }> = {
        "event-name": { sectionId: "basic" },
        "venue-name": { sectionId: "basic" },
        "city": { sectionId: "basic", subAccordion: "location" },
        "country": { sectionId: "basic", subAccordion: "location" },
        "timezone": { sectionId: "basic", subAccordion: "event-details" },
        "event-date": { sectionId: "basic", subAccordion: "event-details" },
        "start-time": { sectionId: "basic", subAccordion: "event-details" },
        "end-time": { sectionId: "basic", subAccordion: "event-details" },
        "doors-open": { sectionId: "basic", subAccordion: "door-schedule" },
        "doors-close": { sectionId: "basic", subAccordion: "door-schedule" },
        "total-event-capacity": { sectionId: "ticketing", subAccordion: "currency-capacity" },
        "normal-capacity": { sectionId: "ticketing", subAccordion: "category-capacities" },
        "normal-releases": { sectionId: "ticketing", subAccordion: "releases" },
        "event-manager": { sectionId: "ownership", subAccordion: "event-manager" },
        "ticket-manager": { sectionId: "ownership", subAccordion: "ticket-manager" },
      };
      
      const mapping = sectionMap[fieldId];
      if (mapping) {
        // Expand the main accordion
        setExpandedSections(prev => new Set([...prev, mapping.sectionId]));
        
        // Expand sub-accordion if needed
        if (mapping.subAccordion === "event-details") setIsEventDetailsExpanded(true);
        if (mapping.subAccordion === "location") setIsLocationExpanded(true);
        if (mapping.subAccordion === "door-schedule") setIsDoorScheduleExpanded(true);
        if (mapping.subAccordion === "currency-capacity") setIsCurrencyCapacityExpanded(true);
        if (mapping.subAccordion === "category-capacities") setIsCategoryCapacitiesExpanded(true);
        if (mapping.subAccordion === "event-manager") setIsEventManagerExpanded(true);
        if (mapping.subAccordion === "ticket-manager") setIsTicketManagerExpanded(true);
        
        // Scroll to section
        setTimeout(() => {
          const sectionElement = document.getElementById(`section-${mapping.sectionId}`);
          if (sectionElement) {
            sectionElement.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 300);
      }
    }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventStatus("draft");
    
    // Use autosave to save
    await autosave.saveNow();
    
    setShowSuccess(true);
    setTimeout(() => {
      router.push("/events");
    }, 1500);
  };

  // Helper function to save event with ownership data
  const saveEvent = (status: "draft" | "published") => {
    if (typeof window === "undefined") return `event-${Date.now()}`;
    
    const tempEventId = `event-${Date.now()}`;
    
    // Form data now stores user IDs directly
    // Determine event date
    const eventDate = formData.eventDurationType === "single-day" 
      ? formData.date 
      : formData.startDate;
    
    // Create event object with ownership
    const eventData = {
      id: tempEventId,
      name: formData.eventName,
      date: eventDate || new Date().toISOString().split('T')[0],
      city: formData.city,
      venue: formData.venueName,
      status: status === "published" ? "published" : "draft" as "draft" | "published" | "past",
      eventManagerUserId: formData.eventManager,
      ticketManagerUserId: formData.ticketManager,
    };
    
    // Save to localStorage (temporary - in real app, save to database)
    try {
      const existingEvents = localStorage.getItem("events");
      const events = existingEvents ? JSON.parse(existingEvents) : [];
      events.push(eventData);
      localStorage.setItem("events", JSON.stringify(events));
    } catch (error) {
      console.warn("Failed to save event:", error);
    }
    
    return tempEventId;
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Publish safety: require latest successful save
    if (autosave.isOffline) {
      alert("You are offline. Reconnect to publish.");
      return;
    }
    
    if (autosave.isDirty) {
      // Save first, then publish
      await autosave.saveNow();
    }
    
    // Validate for publishing
    const validation = validateForPublish();
    if (!validation.valid) {
      alert("Cannot publish event. Please fix the following errors:\n\n" + validation.errors.join("\n"));
      return;
    }

    setEventStatus("published");
    
    // Generate event ID and save event as published
    const tempEventId = eventIdRef.current || `event-${Date.now()}`;
    eventIdRef.current = tempEventId;
    setEventId(tempEventId);
    
    const eventDate = formData.eventDurationType === "single-day"
      ? formData.date
      : formData.startDate;

    const eventData = {
      id: tempEventId,
      name: formData.eventName,
      date: eventDate || new Date().toISOString().split('T')[0],
      city: formData.city,
      venue: formData.venueName,
      status: "published" as const,
      eventManagerUserId: formData.eventManager,
      ticketManagerUserId: formData.ticketManager,
    };

    // Save to localStorage (replace with API call)
    const existingEvents = localStorage.getItem("events");
    const events = existingEvents ? JSON.parse(existingEvents) : [];
    const existingIndex = events.findIndex((e: any) => e.id === tempEventId);
    if (existingIndex >= 0) {
      events[existingIndex] = eventData;
    } else {
      events.push(eventData);
    }
    localStorage.setItem("events", JSON.stringify(events));
    
    // Save ticketing data
    try {
      if (typeof window !== "undefined") {
        saveEventTicketing({
          eventId: tempEventId,
          categories: ticketingCategories,
        });
      }
    } catch (error) {
      console.warn("Failed to save event data:", error);
    }
    
    // Clear draft after successful publish
    autosave.clearDraft();
    
    setShowSuccess(true);
    setTimeout(() => {
      router.push("/events");
    }, 1500);
  };

  const handlePlatformChange = (platform: keyof typeof formData.platforms) => {
    setFormData({
      ...formData,
      platforms: {
        ...formData.platforms,
        [platform]: !formData.platforms[platform],
      },
    });
  };

  // Toggle section expansion
  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };
  
  // Helper to check if section is expanded (with alias for ticketing)
  const isSectionExpanded = (sectionId: string): boolean => {
    if (sectionId === "ticketing") {
      return expandedSections.has("ticketing");
    }
    return expandedSections.has(sectionId);
  };

  // Get section status (completed, missing, not-started)
  const getSectionStatus = (sectionId: string): "completed" | "missing" | "not-started" => {
    switch (sectionId) {
      case "basic": {
        const hasCore =
          !!formData.eventName &&
          !!formData.venueName &&
          !!formData.city &&
          !!formData.country &&
          !!formData.timezone;

        if (!hasCore) return "missing";

        if (formData.eventDurationType === "single-day") {
          const hasSingleDay =
            !!formData.date &&
            !!formData.startTime &&
            !!formData.endTime;
          if (!hasSingleDay) return "missing";
        } else {
          const hasMultiDay =
            !!formData.startDate &&
            !!formData.endDate;
          // Door times are validated separately in Door Schedule section
          if (!hasMultiDay) return "missing";
        }

        return "completed";
      }
      case "ticketing":
        const ticketingComplete = totalEventCapacity > 0 && 
          categoryCapacities.normal > 0 && 
          (ticketingCategories || []).some(c => c?.categoryType === "Normal" && c?.releases?.length > 0);
        if (!ticketingComplete) return "not-started";
        // Check if category capacities sum (including Guest List) <= total event capacity (single source of truth)
        const sumOfCategoryCapacities = getTotalCategoryCapacity();
        if (sumOfCategoryCapacities > totalEventCapacity) return "missing";
        // Check if all required fields are filled
        const hasReleases = (ticketingCategories || []).some(c => 
          c?.releases?.some(r => r?.price > 0 && r?.capacity > 0)
        );
        return hasReleases ? "completed" : "missing";
      case "guest-list":
        if (!hasGuestList) return "not-started";
        const guestListTotal = categoryCapacities.guestList || 0;
        if (guestListTotal <= 0) return "missing";
        const allocated = 
          (guestListAllocations.normal || 0) +
          (guestListAllocations.vip || 0) +
          (guestListAllocations.backstage || 0) +
          (guestListAllocations.goldenCircle || 0);
        if (allocated > guestListTotal) return "missing";
        if (allocated < guestListTotal) return "missing"; // Warning but still missing
        return "completed";
      case "platforms": {
        const hasPlatform = formData.platforms.eventix || formData.platforms.xceed || formData.platforms.raOther;
        if (!hasPlatform) return "not-started";
        // If platforms are selected, check if capacities are allocated
        // For now, platforms section is considered complete if at least one platform is selected
        // Capacity allocation is optional but recommended
        return "completed";
      }
      case "ownership": {
        const hasOwnership = formData.eventManager || formData.ticketManager;
        return hasOwnership ? "completed" : "not-started";
      }
      default:
        return "not-started";
    }
  };

  // Get section summary for collapsed state (compact format)
  const getSectionSummary = (sectionId: string): string => {
    switch (sectionId) {
      case "basic": {
        const parts: string[] = [];
        // Timing: Event: 22:00–04:00 · Europe/Istanbul
        if (formData.startTime && formData.endTime) {
          parts.push(`Event: ${formData.startTime}–${formData.endTime}`);
        }
        if (formData.timezone) {
          parts.push(formData.timezone);
        }
        // Door Schedule: Doors: 22:00–04:00
        if (formData.doorsOpen && formData.doorsClose) {
          parts.push(`Doors: ${formData.doorsOpen}–${formData.doorsClose}`);
        }
        return parts.length > 0 ? parts.join(" · ") : "No timing configured";
      }
      case "ticketing": {
        // Ticketing: TRY · Total 1100 · Paid 1050 · Guest 50
        const parts: string[] = [];
        if (eventCurrency) parts.push(eventCurrency);
        if (totalEventCapacity > 0) {
          parts.push(`Total ${totalEventCapacity.toLocaleString()}`);
          const paidSum = getTotalPaidCapacity();
          if (paidSum > 0) parts.push(`Paid ${paidSum.toLocaleString()}`);
          if (hasGuestList && categoryCapacities.guestList) {
            parts.push(`Guest ${categoryCapacities.guestList.toLocaleString()}`);
          }
        }
        return parts.length > 0 ? parts.join(" · ") : "No ticketing configured";
      }
      case "guest-list":
        if (!hasGuestList) return "Guest list disabled";
        const guestListTotal = categoryCapacities.guestList || 0;
        const guestListAllocated = 
          (guestListAllocations.normal || 0) +
          (guestListAllocations.vip || 0) +
          (guestListAllocations.backstage || 0) +
          (guestListAllocations.goldenCircle || 0);
        return guestListTotal > 0 
          ? `${guestListAllocated.toLocaleString()} / ${guestListTotal.toLocaleString()} allocated`
          : "No capacity set";
      case "platforms": {
        // Platforms: Eventix: 1050 allocated
        const enabledPlatforms = [
          { key: "eventix", name: "Eventix", enabled: formData.platforms.eventix },
          { key: "xceed", name: "Xceed", enabled: formData.platforms.xceed },
          { key: "raOther", name: "RA/Other", enabled: formData.platforms.raOther },
        ].filter(p => p.enabled);
        
        if (enabledPlatforms.length === 0) return "No platforms selected";
        
        const platformSummaries = enabledPlatforms.map(platform => {
          const platformCaps = platformCapacities[platform.key] || {};
          const total = Object.values(platformCaps).reduce((sum: number, val: any) => sum + (val || 0), 0);
          return total > 0 ? `${platform.name}: ${total.toLocaleString()} allocated` : `${platform.name}: Not allocated`;
        });
        
        return platformSummaries.join(" · ");
      }
      case "ownership": {
        // Ownership: Event: Cuneyt · Ticket: Ataberk
        const owners: string[] = [];
        if (formData.eventManager) {
          const eventManagerUser = getAllUsers().find(u => u.id === formData.eventManager);
          owners.push(`Event: ${eventManagerUser?.name || formData.eventManager}`);
        }
        if (formData.ticketManager) {
          const ticketManagerUser = getAllUsers().find(u => u.id === formData.ticketManager);
          owners.push(`Ticket: ${ticketManagerUser?.name || formData.ticketManager}`);
        }
        return owners.length > 0 ? owners.join(" · ") : "No ownership assigned";
      }
      case "time-table": {
        // Time Table: Main Room · 3 slots
        if (timeTableRooms.length === 0) return "No rooms configured";
        const totalSlots = timeTableRooms.reduce((sum, room) => sum + room.slots.length, 0);
        if (timeTableRooms.length === 1) {
          return `${timeTableRooms[0].name} · ${totalSlots} slot${totalSlots !== 1 ? "s" : ""}`;
        }
        return `${timeTableRooms.length} rooms · ${totalSlots} slots`;
      }
      default:
        return "";
    }
  };

  // Format time since last save
  const getTimeSinceSave = (date: Date | null): string => {
    if (!date) return "";
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  return (
    <AppShell title="Add New Event">
      {/* Restore Draft Prompt */}
      {showRestorePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-6 w-6 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-100 mb-2">
                  Restore Unsaved Draft?
                </h3>
                <p className="text-sm text-slate-400 mb-4">
                  We found an unsaved draft from a previous session. Would you like to restore it?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleRestore}
                    className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    Restore
                  </button>
                  <button
                    onClick={handleDiscard}
                    className="flex-1 rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offline Banner */}
      {autosave.isOffline && (
        <div className="sticky top-0 z-40 border-b border-yellow-600/50 bg-yellow-900/20 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm text-yellow-300">
            <WifiOff className="h-4 w-4" />
            <span>Offline – changes are saved locally</span>
          </div>
        </div>
      )}
      {!autosave.isOffline && autosave.isSyncing && (
        <div className="sticky top-0 z-40 border-b border-blue-600/50 bg-blue-900/20 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm text-blue-300">
            <Wifi className="h-4 w-4" />
            <span>Back online – syncing changes…</span>
          </div>
        </div>
      )}

      {/* Venue Change Warning Modal */}
      {showVenueChangeWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-6 w-6 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-100 mb-2">
                  Changing Venue
                </h3>
                <p className="text-sm text-slate-400 mb-4">
                  Changing venue will update capacity & curfew. Continue?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={confirmVenueChange}
                    className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    Continue
                  </button>
                  <button
                    onClick={cancelVenueChange}
                    className="flex-1 rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Event Health Breakdown Modal */}
      {showHealthBreakdown && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowHealthBreakdown(false);
            }
          }}
        >
          <div className="mx-4 w-full max-w-2xl max-h-[85vh] rounded-lg border border-slate-700 bg-slate-900 shadow-xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className={`h-3 w-3 rounded-full ${
                  eventHealth.score >= 80
                    ? "bg-green-500"
                    : eventHealth.score >= 40
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`} />
                <div>
                  <h3 className="text-lg font-semibold text-slate-100">
                    Event Health: {eventHealth.score}%
                  </h3>
                  <p className="text-sm text-slate-400 mt-0.5">
                    {eventHealth.isPublishReady 
                      ? eventHealth.recommendedItems.length > 0
                        ? `Publish-ready · ${eventHealth.recommendedItems.length} optional improvement${eventHealth.recommendedItems.length !== 1 ? 's' : ''} available`
                        : "All required fields are complete"
                      : eventHealth.blockingErrors.length > 0
                      ? `${eventHealth.blockingErrors.length} blocking error${eventHealth.blockingErrors.length !== 1 ? 's' : ''} · ${eventHealth.missingItems.length} required field${eventHealth.missingItems.length !== 1 ? 's' : ''} missing`
                      : `${eventHealth.missingItems.length} required field${eventHealth.missingItems.length !== 1 ? 's' : ''} missing`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowHealthBreakdown(false)}
                className="rounded-md p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                aria-label="Close"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Publish Ready Status */}
              {eventHealth.isPublishReady && (
                <div className="rounded-md border border-green-500/30 bg-green-900/10 p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-400" />
                    <div>
                      <h4 className="text-sm font-semibold text-green-400">Event is Publish-Ready</h4>
                      <p className="text-xs text-green-300 mt-1">
                        All required fields are complete. Optional improvements available below.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Required vs Recommended Breakdown */}
              <div className="rounded-md border border-slate-800/50 bg-slate-950/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-200">Health Breakdown</h4>
                </div>
                <div className="space-y-2">
                  {/* Required Completion */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                      <span className="text-sm text-slate-300">Required Completion</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-100">{eventHealth.requiredScore}%</span>
                      <div className="h-2 w-24 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${eventHealth.requiredScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {/* Recommended Completion */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-purple-500" />
                      <span className="text-sm text-slate-300">Recommended Completion</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-100">{eventHealth.recommendedScore}%</span>
                      <div className="h-2 w-24 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-purple-500 transition-all"
                          style={{ width: `${eventHealth.recommendedScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Total Health Score</span>
                    <span className="text-sm font-semibold text-slate-100">{eventHealth.score}%</span>
                  </div>
                </div>
              </div>

              {/* Blocking Errors */}
              {eventHealth.blockingErrors.length > 0 && (
                <div className="rounded-md border border-red-500/30 bg-red-900/10 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-red-400" />
                    <h4 className="text-sm font-semibold text-red-400">
                      Blocking Errors ({eventHealth.blockingErrors.length})
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {eventHealth.blockingErrors.map((error, idx) => (
                      <li key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-red-300 flex-1">{error.message}</span>
                        {error.fieldId && (
                          <button
                            type="button"
                            onClick={() => {
                              scrollToField(error.fieldId || "");
                              setShowHealthBreakdown(false);
                            }}
                            className="ml-3 text-blue-400 hover:text-blue-300 transition text-sm font-medium"
                          >
                            Go to field →
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Required Missing Items by Section */}
              {Object.entries(eventHealth.missingBySection || {}).length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-slate-200 mb-2">Required Fields Missing</h4>
                  {Object.entries(eventHealth.missingBySection || {}).map(([section, items]) => (
                    <div key={section} className="rounded-md border border-red-500/20 bg-red-900/5 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-slate-300">{section}</h4>
                        <span className="text-xs text-red-400">
                          {items.length} issue{items.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {items.map((item, idx) => (
                          <li key={idx} className="flex items-center justify-between text-sm">
                            <span className="text-slate-400 flex-1">{item.message}</span>
                            {item.fieldId && (
                              <button
                                type="button"
                                onClick={() => {
                                  scrollToField(item.fieldId || "");
                                  setShowHealthBreakdown(false);
                                }}
                                className="ml-3 text-blue-400 hover:text-blue-300 transition text-sm font-medium"
                              >
                                Go to field →
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Recommended Improvements */}
              {Object.entries(eventHealth.recommendedMissingBySection || {}).length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-sm font-semibold text-slate-200">Recommended Improvements</h4>
                    <span className="text-xs text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">
                      Optional
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">
                    These improvements can bring your event health to 100%:
                  </p>
                  {Object.entries(eventHealth.recommendedMissingBySection || {}).map(([section, items]) => (
                    <div key={section} className="rounded-md border border-purple-500/20 bg-purple-900/5 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-slate-300">{section}</h4>
                        <span className="text-xs text-purple-400">
                          {items.length} suggestion{items.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {items.map((item, idx) => (
                          <li key={idx} className="flex items-center justify-between text-sm">
                            <span className="text-slate-400 flex-1">{item.message}</span>
                            {item.fieldId && (
                              <button
                                type="button"
                                onClick={() => {
                                  scrollToField(item.fieldId || "");
                                  setShowHealthBreakdown(false);
                                }}
                                className="ml-3 text-blue-400 hover:text-blue-300 transition text-sm font-medium"
                              >
                                Go to field →
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Warnings */}
              {eventHealth.warnings.length > 0 && (
                <div className="rounded-md border border-yellow-500/30 bg-yellow-900/10 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-400" />
                    <h4 className="text-sm font-semibold text-yellow-400">
                      Warnings ({eventHealth.warnings.length})
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {eventHealth.warnings.map((warning, idx) => (
                      <li key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-yellow-300 flex-1">{warning.message}</span>
                        {warning.fieldId && (
                          <button
                            type="button"
                            onClick={() => {
                              scrollToField(warning.fieldId || "");
                              setShowHealthBreakdown(false);
                            }}
                            className="ml-3 text-blue-400 hover:text-blue-300 transition text-sm font-medium"
                          >
                            View →
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* All Required Complete - Show Recommended */}
              {eventHealth.blockingErrors.length === 0 && 
               eventHealth.warnings.length === 0 && 
               eventHealth.missingItems.length === 0 && 
               eventHealth.recommendedItems.length === 0 && (
                <div className="flex items-center gap-2 rounded-md border border-green-500/30 bg-green-900/10 p-4">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                  <span className="text-sm text-green-300">Perfect! All required fields are complete (100%)</span>
                </div>
              )}
              
              {/* All Required Complete but Recommended Available */}
              {eventHealth.isPublishReady && 
               eventHealth.blockingErrors.length === 0 && 
               eventHealth.missingItems.length === 0 && 
               eventHealth.recommendedItems.length > 0 && (
                <div className="rounded-md border border-green-500/30 bg-green-900/10 p-4">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-green-300 font-medium">All required fields are complete!</p>
                      <p className="text-xs text-green-200/80 mt-1">
                        Your event is publish-ready. Complete the recommended improvements above to reach 100%.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Header */}
        <div>
          <Link
            href="/events"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            Add New Event
          </h1>
          <p className="mt-1 text-sm text-slate-400">
                Create a new event with ticketing, guest list, and distribution settings.
              </p>
              
              {/* Event Health Score */}
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowHealthBreakdown(true)}
                  className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition hover:opacity-80 cursor-pointer ${
                    eventHealth.score >= 80
                      ? "bg-green-500/20 text-green-400 border border-green-500/30"
                      : eventHealth.score >= 40
                      ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                      : "bg-red-500/20 text-red-400 border border-red-500/30"
                  }`}
                >
                  <span>Event Health: {eventHealth.score}%</span>
                  {eventHealth.isPublishReady && (
                    <span className="text-green-300">· Ready to Publish</span>
                  )}
                  {!eventHealth.isPublishReady && eventHealth.missingItems.length > 0 && (
                    <span className="ml-1 opacity-70">
                      ({eventHealth.missingItems.length} required missing)
                    </span>
                  )}
                  {eventHealth.isPublishReady && eventHealth.recommendedItems.length > 0 && (
                    <span className="ml-1 opacity-70 text-purple-300">
                      ({eventHealth.recommendedItems.length} optional improvements)
                    </span>
                  )}
                </button>
                {eventHealth.missingItems.length > 0 && (
                  <div className="text-xs text-slate-400">
                    What's left: {eventHealth.missingItems.length} item{eventHealth.missingItems.length !== 1 ? 's' : ''} — {eventHealth.missingItems.slice(0, 3).map(m => m.message).join(", ")}{eventHealth.missingItems.length > 3 ? "..." : ""}
                  </div>
                )}
        </div>
        </div>
            
            {/* Autosave Status Indicator */}
            <div className="flex items-center gap-3">
              {autosave.isOffline && (
                <div className="flex items-center gap-2 rounded-md border border-yellow-600/50 bg-yellow-900/20 px-3 py-1.5 text-xs text-yellow-300">
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Offline</span>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800/50 px-3 py-1.5 text-xs min-w-[120px]">
                {autosave.status === "saving" && (
                  <>
                    <div className="h-2 w-2 animate-pulse rounded-full bg-blue-400" />
                    <span className="text-slate-300">Saving...</span>
                  </>
                )}
                {autosave.status === "saved" && autosave.lastSaved && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                    <span className="text-slate-300">Saved {getTimeSinceSave(autosave.lastSaved)}</span>
                  </>
                )}
                {autosave.status === "error" && (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                    <span className="text-red-300">Save failed</span>
                  </>
                )}
                {autosave.status === "offline" && (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-yellow-400" />
                    <span className="text-yellow-300">Saved locally</span>
                  </>
                )}
                {autosave.status === "idle" && autosave.isDirty && (
                  <>
                    <div className="h-2 w-2 rounded-full bg-yellow-400" />
                    <span className="text-slate-300">Unsaved changes</span>
                  </>
                )}
                {autosave.status === "idle" && !autosave.isDirty && !autosave.lastSaved && (
                  <>
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                    <span className="text-slate-400">Not saved yet</span>
                  </>
                )}
                {autosave.status === "idle" && !autosave.isDirty && autosave.lastSaved && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                    <span className="text-slate-300">Saved {getTimeSinceSave(autosave.lastSaved)}</span>
                  </>
                )}
              </div>
              <button
                onClick={autosave.saveNow}
                disabled={autosave.status === "saving" || autosave.isOffline}
                className="inline-flex items-center gap-2 rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Save Draft</span>
              </button>
            </div>
          </div>
          
          {/* Section Map - Page-specific navigation */}
          <div className="mt-4 rounded-lg border border-slate-800/70 bg-slate-900/60 p-3 sm:p-4">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2 sm:mb-3">
              Section Map
            </h3>
            <div className="flex flex-wrap gap-2 overflow-x-auto pb-2 -mx-2 px-2 sm:overflow-x-visible sm:pb-0 sm:-mx-0 sm:px-0">
              {[
                { id: "basic", label: "Basic Information" },
                { id: "ticketing", label: "Ticketing" },
                { id: "guest-list", label: "Guest List" },
                { id: "platforms", label: "Platforms" },
                { id: "ownership", label: "Ownership" },
              ].map((section) => {
                const status = getSectionStatus(section.id);
                const isExpanded = expandedSections.has(section.id);
                const sectionRef = `section-${section.id}`;
                
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => {
                      // Scroll to section
                      const element = document.getElementById(sectionRef);
                      if (element) {
                        element.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                      // Open only this accordion
                      if (!isExpanded) {
                        toggleSection(section.id);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium transition-colors min-h-[44px] sm:min-h-0 touch-target ${
                      isExpanded
                        ? "bg-slate-800/70 text-slate-100 border border-slate-700"
                        : "bg-slate-800/40 text-slate-300 hover:text-slate-100 hover:bg-slate-800/60 border border-slate-800/50"
                    }`}
                  >
                    <span className="flex-shrink-0">
                      {status === "completed" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                      ) : status === "missing" ? (
                        <AlertCircle className="h-3.5 w-3.5 text-yellow-400" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </span>
                    <span>{section.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Capacity Summary - Global Anchor (Always Visible) */}
        {(() => {
          const sumOfPaidCapacities = getTotalPaidCapacity();
          const sumOfAllCapacities = getTotalCategoryCapacity(); // Includes Guest List
          // Guest List total from Category Capacities (single source of truth)
          const guestListTotal = (hasGuestList && categoryCapacities.guestList) ? categoryCapacities.guestList : 0;
          const categorySumValid = sumOfAllCapacities <= totalEventCapacity && sumOfAllCapacities > 0;
          const categorySumExceeds = sumOfAllCapacities > totalEventCapacity;
          const categorySumLess = sumOfAllCapacities < totalEventCapacity;
          
          // Build category breakdown with Paid, Guest, and Total
          const categoryBreakdown: Array<{ 
            name: string; 
            paid: number; 
            guest: number;
            total: number;
          }> = [];
          
          // Normal (always present)
          const normalPaid = categoryCapacities.normal || 0;
          const normalGuest = guestListAllocations.normal || 0;
          categoryBreakdown.push({ 
            name: "Normal", 
            paid: normalPaid,
            guest: normalGuest,
            total: normalPaid + normalGuest
          });
          
          // VIP
          if (hasVIP) {
            const vipPaid = categoryCapacities.vip || 0;
            const vipGuest = guestListAllocations.vip || 0;
            categoryBreakdown.push({ 
              name: "VIP", 
              paid: vipPaid,
              guest: vipGuest,
              total: vipPaid + vipGuest
            });
          }
          
          // Backstage
          if (hasBackstage) {
            const backstagePaid = categoryCapacities.backstage || 0;
            const backstageGuest = guestListAllocations.backstage || 0;
            categoryBreakdown.push({ 
              name: "Backstage", 
              paid: backstagePaid,
              guest: backstageGuest,
              total: backstagePaid + backstageGuest
            });
          }
          
          // Golden Circle
          if (hasGoldenCircle) {
            const goldenCirclePaid = categoryCapacities.goldenCircle || 0;
            const goldenCircleGuest = guestListAllocations.goldenCircle || 0;
            categoryBreakdown.push({ 
              name: "Golden Circle", 
              paid: goldenCirclePaid,
              guest: goldenCircleGuest,
              total: goldenCirclePaid + goldenCircleGuest
            });
          }
          
          // Calculate guest list sum
          const guestListSum = 
            (guestListAllocations.normal || 0) +
            (guestListAllocations.vip || 0) +
            (guestListAllocations.backstage || 0) +
            (guestListAllocations.goldenCircle || 0);
          
          // Get enabled platforms
          const enabledPlatforms = [
            { key: "eventix", name: "Eventix", enabled: formData.platforms.eventix },
            { key: "xceed", name: "Xceed", enabled: formData.platforms.xceed },
            { key: "raOther", name: "Resident Advisor / Other", enabled: formData.platforms.raOther },
          ].filter(p => p.enabled);

          // Get enabled categories for platform calculations
          const enabledCategoriesForPlatforms = [
            { key: "normal", name: "Normal", enabled: true, capacity: categoryCapacities.normal || 0 },
            { key: "vip", name: "VIP", enabled: hasVIP, capacity: categoryCapacities.vip || 0 },
            { key: "backstage", name: "Backstage", enabled: hasBackstage, capacity: categoryCapacities.backstage || 0 },
            { key: "goldenCircle", name: "Golden Circle", enabled: hasGoldenCircle, capacity: categoryCapacities.goldenCircle || 0 },
          ].filter(cat => cat.enabled);

          // Calculate platform allocation summary
          const platformSummary = enabledPlatforms.map((platform) => {
            const platformCaps = platformCapacities[platform.key] || {};
            const platformTotal = enabledCategoriesForPlatforms.reduce((sum, cat) => {
              return sum + (platformCaps[cat.key as keyof typeof platformCaps] || 0);
            }, 0);
            
            return {
              platform: platform.name,
              platformKey: platform.key,
              total: platformTotal,
              allocations: enabledCategoriesForPlatforms.map((cat) => {
                const allocated = platformCaps[cat.key as keyof typeof platformCaps] || 0;
                const categoryCapacity = cat.capacity;
                const totalAllocatedForCategory = Object.keys(platformCapacities).reduce((sum, pKey) => {
                  const pCaps = platformCapacities[pKey] || {};
                  return sum + (pCaps[cat.key as keyof typeof pCaps] || 0);
                }, 0);
                const remaining = Math.max(0, categoryCapacity - totalAllocatedForCategory);
                // Correct validation: platform allocation must not exceed category capacity (per-category check)
                // Guest List does NOT affect this validation - we only check sellable category capacity
                const exceeds = allocated > categoryCapacity;
                const unallocated = categoryCapacity > 0 && totalAllocatedForCategory < categoryCapacity;
                
                return {
                  category: cat.name,
                  allocated,
                  categoryCapacity,
                  remaining,
                  exceeds,
                  unallocated,
                };
              }),
            };
          });

          // Calculate per-category platform totals
          const categoryPlatformTotals = enabledCategoriesForPlatforms.map((cat) => {
            const totalAllocated = Object.keys(platformCapacities).reduce((sum, pKey) => {
              const pCaps = platformCapacities[pKey] || {};
              return sum + (pCaps[cat.key as keyof typeof pCaps] || 0);
            }, 0);
            return {
              category: cat.name,
              categoryCapacity: cat.capacity,
              totalAllocated,
              remaining: Math.max(0, cat.capacity - totalAllocated),
              unallocated: totalAllocated < cat.capacity,
            };
          });

          return (
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6">
              {/* Header Row with Title and Chips */}
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100 mb-1">Capacity Summary</h2>
                  <p className="text-xs text-slate-400">Global capacity anchor for all sections</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium tabular-nums ${
                    categorySumValid 
                      ? "bg-green-500/20 text-green-400" 
                      : "bg-red-500/20 text-red-400"
                  }`}>
                    <span>Paid Sum:</span>
                    <span>{sumOfPaidCapacities.toLocaleString()}</span>
                  </span>
                  {hasGuestList && guestListTotal > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-500/20 text-blue-400 tabular-nums">
                      <span>Guest Sum:</span>
                      <span>{guestListSum.toLocaleString()} / {guestListTotal.toLocaleString()}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Tabs */}
              <div className="mb-6 flex gap-2 border-b border-slate-800/70">
                <button
                  type="button"
                  onClick={() => setCapacitySummaryTab("capacity")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    capacitySummaryTab === "capacity"
                      ? "text-slate-100 border-b-2 border-slate-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Capacity
                </button>
                <button
                  type="button"
                  onClick={() => setCapacitySummaryTab("platforms")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    capacitySummaryTab === "platforms"
                      ? "text-slate-100 border-b-2 border-slate-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Platforms
                </button>
                <button
                  type="button"
                  onClick={() => setCapacitySummaryTab("revenue")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    capacitySummaryTab === "revenue"
                      ? "text-slate-100 border-b-2 border-slate-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Revenue
                </button>
              </div>

              {/* Tab Content */}
              {capacitySummaryTab === "capacity" ? (
                <div className="space-y-8">
                  {/* Total Event Capacity - Hero Number (Isolated) */}
                  <div className="text-center py-4">
                    <p className="text-4xl font-bold text-slate-100 mb-1 tabular-nums">
                      {totalEventCapacity.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">Total Event Capacity</p>
                  </div>
                  
                  {/* Per-Category Cards - Centered, Evenly Sized Grid */}
                  {categoryBreakdown.length > 0 && (
                    <div className="flex justify-center">
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 max-w-4xl w-full">
                        {categoryBreakdown.map((cat) => (
                          <div
                            key={cat.name}
                            className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4 flex flex-col"
                            style={{ minHeight: '120px' }}
                          >
                            <p className="text-xs font-medium text-slate-300 mb-4 text-center">{cat.name}</p>
                            <div className="flex-1 flex flex-col justify-between space-y-2.5 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="text-slate-400">Paid:</span>
                                <span className="text-slate-200 font-medium tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                  {cat.paid.toLocaleString()}
                                </span>
                              </div>
                              {hasGuestList && (
                                <div className="flex justify-between items-center">
                                  <span className="text-slate-400">Guest:</span>
                                  <span className="text-slate-200 font-medium tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                    {cat.guest.toLocaleString()}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between items-center pt-2.5 border-t border-slate-800/30 mt-auto">
                                <span className="text-slate-300 font-semibold">Total:</span>
                                <span className="text-slate-100 font-bold text-base tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                  {cat.total.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {categorySumExceeds && totalEventCapacity > 0 && (
                    <p className="text-xs text-red-400 text-center">
                      ⚠️ Category capacities sum ({sumOfAllCapacities.toLocaleString()}) exceeds Total Event Capacity ({totalEventCapacity.toLocaleString()}). Please reduce category capacities.
                    </p>
                  )}
                  {categorySumLess && totalEventCapacity > 0 && (
                    <p className="text-xs text-yellow-400 text-center">
                      ⚠️ Category capacities sum ({sumOfAllCapacities.toLocaleString()}) is less than Total Event Capacity ({totalEventCapacity.toLocaleString()}). Please allocate all capacity to categories.
                    </p>
                  )}
                </div>
              ) : capacitySummaryTab === "platforms" ? (
                <div className="space-y-4">
                  {enabledPlatforms.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-sm text-slate-400">No platforms selected</p>
                      <p className="text-xs text-slate-500 mt-1">Select platforms in the Platforms / Distribution section</p>
                    </div>
                  ) : (
                    <>
                      {/* Platform Summary Table */}
                      <div className="space-y-3">
                        {platformSummary.map((platform) => (
                          <div
                            key={platform.platformKey}
                            className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4"
                          >
                            <div className="flex items-center justify-between mb-3">
                              <h3 className="text-sm font-semibold text-slate-200">{platform.platform}</h3>
                              <span className="text-xs text-slate-400 tabular-nums">
                                Total: {platform.total.toLocaleString()}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                              {platform.allocations.map((alloc) => (
                                <div key={alloc.category} className="text-xs">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-slate-400">{alloc.category}:</span>
                                    <span className={`font-medium tabular-nums ${
                                      alloc.exceeds ? "text-red-400" : "text-slate-200"
                                    }`}>
                                      {alloc.allocated.toLocaleString()}
                                    </span>
                                  </div>
                                  {alloc.exceeds && (
                                    <p className="text-[10px] text-red-400 mt-0.5">
                                      Exceeds limit
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Category Platform Totals */}
                      <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Per-Category Platform Totals</h3>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                          {categoryPlatformTotals.map((cat) => (
                            <div key={cat.category} className="text-xs">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-slate-400">{cat.category}:</span>
                                <span className="text-slate-200 font-medium tabular-nums">
                                  {cat.totalAllocated.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Remaining:</span>
                                <span className={`tabular-nums ${
                                  cat.unallocated ? "text-yellow-400" : "text-slate-300"
                                }`}>
                                  {cat.remaining.toLocaleString()}
                                </span>
                              </div>
                              {cat.unallocated && (
                                <p className="text-[10px] text-yellow-400 mt-1">
                                  ⚠️ Unallocated
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Warnings */}
                      {(() => {
                        const hasUnallocated = categoryPlatformTotals.some(cat => cat.unallocated);
                        const hasExceeds = platformSummary.some(p => 
                          p.allocations.some(a => a.exceeds)
                        );
                        
                        if (!hasUnallocated && !hasExceeds) return null;
                        
                        return (
                          <div className="space-y-2">
                            {hasUnallocated && (
                              <p className="text-xs text-yellow-400">
                                ⚠️ Some categories have unallocated capacity. Allocate all capacity in Platforms / Distribution section.
                              </p>
                            )}
                            {hasExceeds && (
                              <p className="text-xs text-red-400">
                                ⚠️ Some platform allocations exceed category limits. Review allocations in Platforms / Distribution section.
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              ) : capacitySummaryTab === "revenue" ? (
                // Revenue Tab
                (() => {
                  // Check if any categories have pricing configured
                  const hasPricing = ticketingCategories.some((cat) => 
                    cat?.releases?.some((r) => r.enabled && r.price > 0)
                  );
                  
                  if (!hasPricing) {
                    // Empty state - no pricing configured
                    return (
                      <div className="space-y-4">
                        <div className="text-center py-12">
                          <div className="max-w-md mx-auto">
                            <p className="text-lg font-semibold text-slate-200 mb-2">Revenue Overview</p>
                            <p className="text-sm text-slate-400 mb-4">
                              Revenue calculation will appear here once ticket pricing is configured.
                            </p>
                            <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4 text-left">
                              <p className="text-xs font-medium text-slate-300 mb-2">To see revenue:</p>
                              <ol className="text-xs text-slate-400 space-y-1.5 list-decimal list-inside">
                                <li>Go to the <span className="text-slate-300 font-medium">Ticketing</span> section</li>
                                <li>Configure ticket releases with prices</li>
                                <li>Set capacity for each category</li>
                                <li>Revenue will calculate automatically</li>
                              </ol>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  
                  // Calculate revenue for each category
                  const revenueBreakdown = categoryBreakdown.map((cat) => {
                    // Map category name to TicketCategoryType
                    const categoryTypeMap: { [key: string]: TicketCategoryType } = {
                      "Normal": "Normal",
                      "VIP": "VIP",
                      "Backstage": "Backstage",
                      "Golden Circle": "Normal",
                    };
                    
                    const categoryType = categoryTypeMap[cat.name] || "Normal";
                    const ticketingCategory = ticketingCategories.find(
                      (tc) => tc?.categoryType === categoryType
                    );
                    
                    // Calculate sellable tickets (paid capacity)
                    const sellableTickets = cat.paid;
                    
                    // Calculate average price and release breakdown
                    let averagePrice = 0;
                    let releaseBreakdown: Array<{
                      releaseName: string;
                      quantity: number;
                      price: number;
                      revenue: number;
                    }> = [];
                    
                    if (ticketingCategory && ticketingCategory.releases && ticketingCategory.releases.length > 0) {
                      const enabledReleases = ticketingCategory.releases.filter((r) => r.enabled && r.price > 0);
                      if (enabledReleases.length > 0) {
                        // Calculate release-level breakdown
                        const totalReleaseCapacity = enabledReleases.reduce((sum, r) => sum + (r.capacity || 0), 0);
                        
                        if (totalReleaseCapacity > 0) {
                          // Distribute sellable tickets proportionally across releases based on capacity
                          releaseBreakdown = enabledReleases.map((release) => {
                            const releaseCapacity = release.capacity || 0;
                            const releaseProportion = releaseCapacity / totalReleaseCapacity;
                            const releaseQuantity = Math.floor(sellableTickets * releaseProportion);
                            const releaseRevenue = releaseQuantity * release.price;
                            
                            return {
                              releaseName: release.releaseType,
                              quantity: releaseQuantity,
                              price: release.price,
                              revenue: releaseRevenue,
                            };
                          });
                          
                          // Calculate weighted average price
                          averagePrice = enabledReleases.reduce((sum, r) => {
                            const weight = (r.capacity || 0) / totalReleaseCapacity;
                            return sum + (r.price * weight);
                          }, 0);
                        } else {
                          // If no capacity allocated, distribute evenly and use simple average
                          const ticketsPerRelease = Math.floor(sellableTickets / enabledReleases.length);
                          releaseBreakdown = enabledReleases.map((release) => {
                            const releaseQuantity = ticketsPerRelease;
                            const releaseRevenue = releaseQuantity * release.price;
                            
                            return {
                              releaseName: release.releaseType,
                              quantity: releaseQuantity,
                              price: release.price,
                              revenue: releaseRevenue,
                            };
                          });
                          
                          averagePrice = enabledReleases.reduce((sum, r) => sum + r.price, 0) / enabledReleases.length;
                        }
                      }
                    }
                    
                    // Calculate category revenue: sum of release revenues (or fallback to sellableTickets * averagePrice)
                    const categoryRevenue = releaseBreakdown.length > 0
                      ? releaseBreakdown.reduce((sum, r) => sum + r.revenue, 0)
                      : sellableTickets * averagePrice;
                    
                    return {
                      name: cat.name,
                      sellableTickets,
                      averagePrice,
                      categoryRevenue,
                      releaseBreakdown,
                    };
                  });
                  
                  // Calculate total revenue (Gross Revenue)
                  const grossRevenue = revenueBreakdown.reduce((sum, cat) => sum + cat.categoryRevenue, 0);
                  
                  // Calculate platform commissions
                  const enabledPlatforms = [
                    { key: "eventix", name: "Eventix", enabled: formData.platforms.eventix },
                    { key: "xceed", name: "Xceed", enabled: formData.platforms.xceed },
                    { key: "raOther", name: "Resident Advisor / Other", enabled: formData.platforms.raOther },
                  ].filter(p => p.enabled);

                  // Calculate revenue per platform based on capacity allocation
                  const platformRevenues = enabledPlatforms.map((platform) => {
                    const platformKey = platform.key;
                    const platformCaps = platformCapacities[platformKey] || {};
                    const platformData = findPlatformById(platformKey === "raOther" ? "resident-advisor" : platformKey);
                    
                    // Calculate platform's share of revenue based on capacity allocation
                    let platformRevenue = 0;
                    revenueBreakdown.forEach((cat) => {
                      const categoryTypeMap: { [key: string]: string } = {
                        "Normal": "normal",
                        "VIP": "vip",
                        "Backstage": "backstage",
                        "Golden Circle": "goldenCircle",
                      };
                      const categoryKey = categoryTypeMap[cat.name];
                      if (categoryKey) {
                        const allocatedToPlatform = platformCaps[categoryKey as keyof typeof platformCaps] || 0;
                        const categoryTotalCapacity = cat.sellableTickets;
                        if (categoryTotalCapacity > 0) {
                          const platformShare = allocatedToPlatform / categoryTotalCapacity;
                          platformRevenue += cat.categoryRevenue * platformShare;
                        }
                      }
                    });

                    const commissionRate = platformData?.commissionRate || 0;
                    const commission = platformRevenue * (commissionRate / 100);
                    const cardFeeRate = platformData?.cardPaymentFee || 0;
                    const cardFees = platformRevenue * (cardFeeRate / 100);
                    const serviceFeeRate = platformData?.serviceFeeRate || 0;
                    const serviceFees = platformRevenue * (serviceFeeRate / 100);
                    const totalPlatformFees = commission + cardFees + serviceFees;

                    return {
                      platform: platform.name,
                      platformKey: platformKey,
                      revenue: platformRevenue,
                      commission,
                      cardFees,
                      serviceFees,
                      totalFees: totalPlatformFees,
                      commissionRate,
                      cardFeeRate,
                      serviceFeeRate,
                      taxResponsibility: platformData?.taxResponsibility || "Organizer",
                    };
                  });

                  const totalPlatformFees = platformRevenues.reduce((sum, p) => sum + p.totalFees, 0);

                  // Calculate estimated taxes (simplified: 20% VAT for Turkey, 19% for EU, varies by country)
                  // Tax responsibility: if platform handles tax, no tax deduction; if organizer, apply tax
                  const taxRate = formData.country === "Turkey" ? 0.20 : 
                                 formData.country === "Germany" || formData.country === "France" ? 0.19 :
                                 0.18; // Default 18%
                  
                  // Only apply tax if organizer is responsible (gross revenue - platform fees that organizer pays tax on)
                  const taxableRevenue = grossRevenue - totalPlatformFees;
                  const estimatedTaxes = taxableRevenue * taxRate;

                  // Net Revenue = Gross - Platform Fees - Taxes
                  const netRevenue = grossRevenue - totalPlatformFees - estimatedTaxes;
                  
                  // Format currency
                  const currencySymbol = eventCurrency === "TRY" ? "₺" : eventCurrency === "EUR" ? "€" : "$";
                  const formatCurrency = (amount: number) => {
                    return `${currencySymbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  };
                  
                  const totalFeesAndTaxes = totalPlatformFees + estimatedTaxes;

                  return (
                    <div className="space-y-4">
                      {/* Net Revenue - Hero Number (Always Visible) */}
                      <div className="text-center py-6 border-b border-slate-800/50">
                        <p className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wide">Net Revenue</p>
                        <p className="text-5xl font-bold text-green-400 mb-2 tabular-nums">
                          {formatCurrency(netRevenue)}
                        </p>
                        <p className="text-xs text-slate-400">After commissions & taxes ({eventCurrency})</p>
                      </div>

                      {/* Collapsed Summary View */}
                      <div className="space-y-3">
                        {/* Gross Revenue Summary */}
                        <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-200">Gross Revenue</span>
                            <span className="text-lg font-bold text-slate-100 tabular-nums">
                              {formatCurrency(grossRevenue)}
                            </span>
                          </div>
                        </div>

                        {/* Total Fees & Taxes Summary */}
                        <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-200">Total Fees & Taxes</span>
                            <span className="text-lg font-bold text-red-400 tabular-nums">
                              -{formatCurrency(totalFeesAndTaxes)}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-4 text-xs text-slate-400">
                            <span>Platform Fees: {formatCurrency(totalPlatformFees)}</span>
                            <span>Taxes: {formatCurrency(estimatedTaxes)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Expand/Collapse Toggle */}
                      <button
                        type="button"
                        onClick={() => setIsRevenueBreakdownExpanded(!isRevenueBreakdownExpanded)}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800/50 bg-slate-950/50 hover:bg-slate-900/50 transition-colors text-sm font-medium text-slate-300"
                      >
                        <span>{isRevenueBreakdownExpanded ? "Hide" : "View"} detailed breakdown</span>
                        {isRevenueBreakdownExpanded ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </button>

                      {/* Expanded Finance-Grade Breakdown */}
                      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${
                        isRevenueBreakdownExpanded ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"
                      }`}>
                        <div className="space-y-4 pt-2">
                          {/* Gross Revenue (Detailed) */}
                          <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-semibold text-slate-200">Gross Revenue</span>
                              <span className="text-lg font-bold text-slate-100 tabular-nums">
                                {formatCurrency(grossRevenue)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">Total ticket sales revenue</p>
                          </div>

                        {/* Platform Commissions */}
                        {platformRevenues.length > 0 && (
                          <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-semibold text-slate-200">Platform Fees</span>
                              <span className="text-lg font-bold text-red-400 tabular-nums">
                                -{formatCurrency(totalPlatformFees)}
                              </span>
                            </div>
                            <div className="space-y-2.5 pt-2 border-t border-slate-800/30">
                              {platformRevenues.map((p) => (
                                <div key={p.platformKey} className="flex items-start justify-between text-xs">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-medium text-slate-300">{p.platform}</span>
                                      <span className="text-slate-500">
                                        ({p.commissionRate}% + {p.cardFeeRate}% card + {p.serviceFeeRate}% service)
                                      </span>
                                    </div>
                                    <div className="text-slate-500 pl-4 space-y-0.5">
                                      <div className="flex justify-between">
                                        <span>Revenue:</span>
                                        <span className="tabular-nums">{formatCurrency(p.revenue)}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>Commission ({p.commissionRate}%):</span>
                                        <span className="tabular-nums text-red-300">-{formatCurrency(p.commission)}</span>
                                      </div>
                                      {p.cardFees > 0 && (
                                        <div className="flex justify-between">
                                          <span>Card Fees ({p.cardFeeRate}%):</span>
                                          <span className="tabular-nums text-red-300">-{formatCurrency(p.cardFees)}</span>
                                        </div>
                                      )}
                                      {p.serviceFees > 0 && (
                                        <div className="flex justify-between">
                                          <span>Service Fees ({p.serviceFeeRate}%):</span>
                                          <span className="tabular-nums text-red-300">-{formatCurrency(p.serviceFees)}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-right ml-4">
                                    <span className="text-sm font-semibold text-red-400 tabular-nums">
                                      -{formatCurrency(p.totalFees)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Estimated Taxes */}
                        <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <span className="text-sm font-semibold text-slate-200">Estimated Taxes</span>
                              <span className="text-xs text-slate-400 ml-2">
                                ({Math.round(taxRate * 100)}% VAT, {formData.country || "estimated"})
                              </span>
                            </div>
                            <span className="text-lg font-bold text-yellow-400 tabular-nums">
                              -{formatCurrency(estimatedTaxes)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            Calculated on taxable revenue: {formatCurrency(taxableRevenue)}
                          </p>
                        </div>

                        {/* Net Revenue Summary */}
                        <div className="rounded-lg border-2 border-green-500/30 bg-green-950/10 p-5">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-sm font-semibold text-green-400">Net Revenue</span>
                              <p className="text-xs text-slate-400 mt-1">
                                Amount you'll receive after all fees and taxes
                              </p>
                            </div>
                            <span className="text-2xl font-bold text-green-400 tabular-nums">
                              {formatCurrency(netRevenue)}
                            </span>
                          </div>
                        </div>
                        </div>
                      </div>

                      {/* Category Breakdown (Collapsible Reference) */}
                      {revenueBreakdown.length > 0 && (
                        <div className="rounded-lg border border-slate-800/50 bg-slate-950/50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setExpandedRevenueCategory(expandedRevenueCategory === "breakdown" ? null : "breakdown")}
                            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-900/50 transition-colors"
                          >
                            <span className="text-sm font-medium text-slate-300">Category Breakdown (Reference)</span>
                            {expandedRevenueCategory === "breakdown" ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                          </button>
                          {expandedRevenueCategory === "breakdown" && (
                            <div className="px-4 pb-4 pt-2 space-y-3">
                              {revenueBreakdown.map((cat) => (
                                <div key={cat.name} className="flex items-center justify-between text-xs py-2 border-b border-slate-800/30 last:border-0">
                                  <div className="flex-1">
                                    <span className="text-slate-300 font-medium">{cat.name}</span>
                                    <span className="text-slate-500 ml-2">
                                      ({cat.sellableTickets.toLocaleString()} tickets × {formatCurrency(cat.averagePrice)} avg)
                                    </span>
                                  </div>
                                  <span className="text-slate-200 font-semibold tabular-nums">
                                    {formatCurrency(cat.categoryRevenue)}
                                  </span>
                                </div>
                              ))}
                              <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-800/50 text-sm">
                                <span className="text-slate-300 font-semibold">Gross Revenue:</span>
                                <span className="text-green-400 font-bold tabular-nums">
                                  {formatCurrency(grossRevenue)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : null}
            </div>
          );
        })()}


        <form className="space-y-4">
          {/* SECTION 1: Basic Info */}
          <div id="section-basic" className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("basic")}
              className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                {expandedSections.has("basic") ? (
                  <ChevronUp className="h-5 w-5 text-slate-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-100">
                  Basic Information
                </h2>
                  {!expandedSections.has("basic") && (
                    <p className="mt-1 text-xs text-slate-400">
                      {getSectionSummary("basic")}
                    </p>
                  )}
                </div>
                {(() => {
                  const status = getSectionStatus("basic");
                  return (
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${
                      status === "completed" ? "bg-green-500/20 text-green-400" :
                      status === "missing" ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-slate-700/50 text-slate-400"
                    }`}>
                      {status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                      {status === "missing" && <AlertCircle className="h-3 w-3" />}
                      {status === "not-started" && <Circle className="h-3 w-3" />}
                      {status === "completed" ? "Completed" : status === "missing" ? "Missing fields" : "Not started"}
                    </span>
                  );
                })()}
              </div>
            </button>
            {expandedSections.has("basic") ? (
              <div className="p-6 pt-0 space-y-4">
                {/* Sub-accordion: Event Details (default open) */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setIsEventDetailsExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isEventDetailsExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">Event Details</span>
                    </div>
                  </button>
                  {isEventDetailsExpanded && (
                    <div className="px-4 pb-4 pt-2">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {/* Event Name */}
              <div className="md:col-span-2">
                <label
                  htmlFor="eventName"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Event Name *
                </label>
                <input
                  type="text"
                  id="eventName"
                  value={formData.eventName}
                  onChange={(e) =>
                    setFormData({ ...formData, eventName: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3 sm:py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 min-h-[44px] sm:min-h-0"
                  placeholder="Enter event name"
                />
              </div>

                        {/* Event Description */}
              <div className="md:col-span-2">
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Event Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={4}
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3 sm:py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 min-h-[44px] sm:min-h-0"
                  placeholder="Describe your event..."
                />
              </div>

                        {/* Event Duration Type */}
                        <div className="md:col-span-2">
                          <label className="mb-2 block text-sm font-medium text-slate-300">
                            Event Duration
                          </label>
                          <div className="inline-flex rounded-lg border border-slate-800/70 bg-slate-950/50 p-1 text-xs">
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, eventDurationType: "single-day" })}
                              className={`px-3 py-2.5 sm:py-1.5 rounded-md font-medium min-h-[44px] sm:min-h-0 ${
                                formData.eventDurationType === "single-day"
                                  ? "bg-slate-100 text-slate-900"
                                  : "text-slate-300 hover:text-white"
                              }`}
                            >
                              Single-day event
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, eventDurationType: "multi-day" })}
                              className={`ml-1 px-3 py-1.5 rounded-md font-medium ${
                                formData.eventDurationType === "multi-day"
                                  ? "bg-slate-100 text-slate-900"
                                  : "text-slate-300 hover:text-white"
                              }`}
                            >
                              Multi-day event
                            </button>
                          </div>
                        </div>

                        {/* Single-day fields */}
                        {formData.eventDurationType === "single-day" && (
                          <>
              <div>
                <label
                  htmlFor="date"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                                Event Date *
                </label>
                <input
                  type="date"
                  id="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                />
              </div>

              <div>
                <label
                                htmlFor="startTime"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                                Start Time *
                </label>
                <input
                  type="time"
                                id="startTime"
                                value={formData.startTime}
                  onChange={(e) =>
                                  setFormData({ ...formData, startTime: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                />
              </div>

                            <div>
                              <label
                                htmlFor="endTime"
                                className="mb-2 block text-sm font-medium text-slate-300"
                              >
                                End Time *
                              </label>
                              <input
                                type="time"
                                id="endTime"
                                value={formData.endTime}
                                onChange={(e) =>
                                  setFormData({ ...formData, endTime: e.target.value })
                                }
                                required
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              />
                            </div>
                          </>
                        )}

                        {/* Multi-day fields */}
                        {formData.eventDurationType === "multi-day" && (
                          <>
                            <div>
                              <label
                                htmlFor="startDate"
                                className="mb-2 block text-sm font-medium text-slate-300"
                              >
                                Start Date *
                              </label>
                              <input
                                type="date"
                                id="startDate"
                                value={formData.startDate}
                                onChange={(e) =>
                                  setFormData({ ...formData, startDate: e.target.value })
                                }
                                required
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="endDate"
                                className="mb-2 block text-sm font-medium text-slate-300"
                              >
                                End Date *
                              </label>
                              <input
                                type="date"
                                id="endDate"
                                value={formData.endDate}
                                onChange={(e) =>
                                  setFormData({ ...formData, endDate: e.target.value })
                                }
                                required
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              />
                            </div>

                          </>
                        )}

                        {/* Timezone */}
              <div>
                <label
                  htmlFor="timezone"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Timezone *
                </label>
                <select
                  id="timezone"
                  value={formData.timezone}
                  onChange={(e) =>
                    setFormData({ ...formData, timezone: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                >
                  <option value="Europe/Istanbul">Europe/Istanbul</option>
                  <option value="Europe/Lisbon">Europe/Lisbon</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="America/New_York">America/New_York</option>
                  <option value="America/Los_Angeles">America/Los_Angeles</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                </select>
                <p className="mt-1 text-xs text-slate-400">
                  Event times are shown in {formData.timezone}
                </p>
                        </div>
                      </div>
                    </div>
                  )}
              </div>

                {/* Sub-accordion: Location (collapsed by default) */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setIsLocationExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isLocationExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">Location</span>
                    </div>
                  </button>
                  {isLocationExpanded && (
                    <div className="px-4 pb-4 pt-2">
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="venueName"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Venue Name *
                </label>
                <input
                  type="text"
                  id="venueName"
                  value={formData.venueName}
                  onChange={(e) => handleVenueChange(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3 sm:py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 min-h-[44px] sm:min-h-0"
                  placeholder="Enter venue name"
                />
                {(() => {
                  const venueData = getVenueData(formData.venueName);
                  if (venueData) {
                    return (
                      <p className="mt-1 text-xs text-slate-400">
                        Max capacity: {venueData.maxCapacity.toLocaleString()} · Curfew: {venueData.curfewTime}
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  City *
                </label>
                <input
                  type="text"
                  id="city"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3 sm:py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 min-h-[44px] sm:min-h-0"
                  placeholder="Enter city"
                />
              </div>

              <div>
                <label
                  htmlFor="country"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Country *
                </label>
                <input
                  type="text"
                  id="country"
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({ ...formData, country: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-3 sm:py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 min-h-[44px] sm:min-h-0"
                  placeholder="Enter country"
                />
                        </div>
                      </div>
                    </div>
                  )}
              </div>

                {/* Sub-accordion: Door Schedule (collapsed by default) - Single source of truth for door times */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                    <button
                      type="button"
                      onClick={() => setIsDoorScheduleExpanded((prev) => !prev)}
                      className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {isDoorScheduleExpanded ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                        <div className="flex-1">
                          <span className="text-sm font-medium text-slate-200">Door Schedule</span>
                          {!isDoorScheduleExpanded && formData.doorsOpen && formData.doorsClose && (
                            <p className="mt-0.5 text-xs text-slate-400">
                              Doors: {formData.doorsOpen}–{formData.doorsClose}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                    {isDoorScheduleExpanded && (
                      <div className="px-4 pb-4 pt-2">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                              htmlFor="doorsOpen"
                              className="mb-1 block text-xs font-medium text-slate-400"
                >
                              Door Opens At
                </label>
                <input
                              type="time"
                              id="doorsOpen"
                              value={formData.doorsOpen}
                  onChange={(e) =>
                                setFormData({ ...formData, doorsOpen: e.target.value })
                  }
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                />
              </div>
                          <div>
                            <label
                              htmlFor="doorsClose"
                              className="mb-1 block text-xs font-medium text-slate-400"
                            >
                              Door Closes At
                            </label>
                            <input
                              type="time"
                              id="doorsClose"
                              value={formData.doorsClose}
                              onChange={(e) =>
                                setFormData({ ...formData, doorsClose: e.target.value })
                              }
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                            />
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          Used for guest list &amp; Time Table validation.
                        </p>
                      </div>
                    )}
                  </div>

                {/* Sub-accordion: Time Table (collapsed by default) */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setIsTimeTableExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                        <div className="flex items-center gap-2">
                          {isTimeTableExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                          <div className="flex-1">
                            <span className="text-sm font-medium text-slate-200">
                              Time Table
                            </span>
                            {!isTimeTableExpanded && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                {getSectionSummary("time-table")}
                              </p>
                            )}
                          </div>
                          {isTimeTableExpanded && (
                            <span className="text-xs text-slate-400">
                              {(() => {
                                const totalSlots = timeTableRooms.reduce((sum, room) => sum + room.slots.length, 0);
                                if (totalSlots === 0) return "No slots yet";
                                const roomCount = timeTableRooms.length;
                                if (roomCount === 1) {
                                  return `${totalSlots} slot${totalSlots !== 1 ? "s" : ""} configured`;
                                }
                                return `${totalSlots} slots across ${roomCount} rooms`;
                              })()}
                            </span>
                          )}
                        </div>
                      </button>

                      {isTimeTableExpanded && (
                        <div className="px-4 pb-4 pt-2 space-y-4">
                          {(() => {
                            const { open, close } = getDoorRange();
                            return (
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                                <div>
                                  <span className="font-medium text-slate-300">Door Range:&nbsp;</span>
                                  {open && close
                                    ? `${open} → ${close}`
                                    : "Set door open & close times to enable precise validation"}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Rooms Management */}
                          {timeTableRooms.length > 0 && (
                            <div className="space-y-4">
                              {/* Room Tabs (only if multiple rooms) */}
                              {timeTableRooms.length > 1 && (
                                <div className="flex flex-wrap gap-2 border-b border-slate-800/70 pb-2">
                                  {timeTableRooms.map((room) => (
                                    <button
                                      key={room.id}
                                      type="button"
                                      onClick={() => setSelectedRoomId(room.id)}
                                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                                        selectedRoomId === room.id
                                          ? "bg-slate-100 text-slate-900"
                                          : "bg-slate-900/70 text-slate-300 hover:bg-slate-800"
                                      }`}
                                    >
                                      {room.name}
                                      {room.isDefault && (
                                        <span className="ml-1 text-[10px] text-slate-500">(Main)</span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Room Content */}
                              {timeTableRooms.map((room) => {
                                // If only one room, show it always; otherwise show selected room
                                if (timeTableRooms.length > 1 && selectedRoomId !== room.id) return null;

                                return (
                                  <div key={room.id} className="space-y-3">
                                    {/* Room Header */}
                                    <div className="flex items-center justify-between gap-2 p-2 rounded-md bg-slate-900/50 border border-slate-800/70">
                                      <div className="flex items-center gap-2 flex-1">
                                        <input
                                          type="text"
                                          value={room.name}
                                          onChange={(e) =>
                                            setTimeTableRooms((prev) =>
                                              prev.map((r) =>
                                                r.id === room.id ? { ...r, name: e.target.value } : r
                                              )
                                            )
                                          }
                                          placeholder="Room Name (e.g. Main Room)"
                                          className="flex-1 rounded-lg border border-slate-800/70 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                        />
                                        <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={room.isDefault}
                                            onChange={(e) => {
                                              setTimeTableRooms((prev) =>
                                                prev.map((r) => ({
                                                  ...r,
                                                  isDefault: r.id === room.id ? e.target.checked : false,
                                                }))
                                              );
                                            }}
                                            className="h-3 w-3 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                                          />
                                          <span>Default/Main</span>
                                        </label>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (room.slots.length > 0) {
                                            if (
                                              !confirm(
                                                `Remove "${room.name}"? This will delete ${room.slots.length} slot(s).`
                                              )
                                            )
                                              return;
                                          }
                                          setTimeTableRooms((prev) => prev.filter((r) => r.id !== room.id));
                                          if (selectedRoomId === room.id) {
                                            const remaining = timeTableRooms.filter((r) => r.id !== room.id);
                                            setSelectedRoomId(remaining.length > 0 ? remaining[0].id : null);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-[10px] font-medium text-red-300 hover:bg-red-500/20"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        Remove Room
                                      </button>
                                    </div>

                                    {/* Slots for this room */}
                                    {room.slots.length > 0 && (
                                      <div className="space-y-2">
                                        {room.slots.map((slot, index) => (
                                          <div
                                            key={slot.id}
                                            className="rounded-md border border-slate-800/70 bg-slate-950/70 p-3 space-y-3"
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-xs font-medium text-slate-300">
                                                Slot {index + 1}
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setTimeTableRooms((prev) =>
                                                    prev.map((r) =>
                                                      r.id === room.id
                                                        ? {
                                                            ...r,
                                                            slots: r.slots.filter((s) => s.id !== slot.id),
                                                          }
                                                        : r
                                                    )
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-[10px] font-medium text-red-300 hover:bg-red-500/20"
                                              >
                                                <Trash2 className="h-3 w-3" />
                                                Remove
                                              </button>
                                            </div>

                                            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label
                                                  htmlFor={`slot-start-${slot.id}`}
                                                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                                                  Start Time
                </label>
                <input
                                                  type="time"
                                                  id={`slot-start-${slot.id}`}
                                                  value={slot.startTime}
                  onChange={(e) =>
                                                    setTimeTableRooms((prev) =>
                                                      prev.map((r) =>
                                                        r.id === room.id
                                                          ? {
                                                              ...r,
                                                              slots: r.slots.map((s) =>
                                                                s.id === slot.id
                                                                  ? { ...s, startTime: e.target.value }
                                                                  : s
                                                              ),
                                                            }
                                                          : r
                                                      )
                                                    )
                                                  }
                                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                />
              </div>

                                              <div>
                                                <label
                                                  htmlFor={`slot-end-${slot.id}`}
                                                  className="mb-1 block text-xs font-medium text-slate-400"
                                                >
                                                  End Time
                                                </label>
                                                <input
                                                  type="time"
                                                  id={`slot-end-${slot.id}`}
                                                  value={slot.endTime}
                                                  onChange={(e) =>
                                                    setTimeTableRooms((prev) =>
                                                      prev.map((r) =>
                                                        r.id === room.id
                                                          ? {
                                                              ...r,
                                                              slots: r.slots.map((s) =>
                                                                s.id === slot.id
                                                                  ? { ...s, endTime: e.target.value }
                                                                  : s
                                                              ),
                                                            }
                                                          : r
                                                      )
                                                    )
                                                  }
                                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                                />
                                              </div>

                                              <div>
                                                <label
                                                  htmlFor={`slot-artist-${slot.id}`}
                                                  className="mb-1 block text-xs font-medium text-slate-400"
                                                >
                                                  Artist Name
                                                </label>
                                                <input
                                                  type="text"
                                                  id={`slot-artist-${slot.id}`}
                                                  value={slot.artistName}
                                                  onChange={(e) =>
                                                    setTimeTableRooms((prev) =>
                                                      prev.map((r) =>
                                                        r.id === room.id
                                                          ? {
                                                              ...r,
                                                              slots: r.slots.map((s) =>
                                                                s.id === slot.id
                                                                  ? { ...s, artistName: e.target.value }
                                                                  : s
                                                              ),
                                                            }
                                                          : r
                                                      )
                                                    )
                                                  }
                                                  placeholder="Artist / Act"
                                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                                />
                                              </div>

                                              <div>
                                                <label
                                                  htmlFor={`slot-billing-${slot.id}`}
                                                  className="mb-1 block text-xs font-medium text-slate-400"
                                                >
                                                  Billing
                                                </label>
                                                <select
                                                  id={`slot-billing-${slot.id}`}
                                                  value={slot.billing}
                                                  onChange={(e) =>
                                                    setTimeTableRooms((prev) =>
                                                      prev.map((r) =>
                                                        r.id === room.id
                                                          ? {
                                                              ...r,
                                                              slots: r.slots.map((s) =>
                                                                s.id === slot.id
                                                                  ? {
                                                                      ...s,
                                                                      billing: e.target.value as TimeTableBilling,
                                                                    }
                                                                  : s
                                                              ),
                                                            }
                                                          : r
                                                      )
                                                    )
                                                  }
                                                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                                >
                                                  <option value="Headliner">Headliner</option>
                                                  <option value="Subheadliner">Subheadliner</option>
                                                  <option value="Undercard">Undercard</option>
                                                </select>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {/* Add Slot button for this room */}
                                    <div className="pt-1">
                                      {(() => {
                                        const { open, close } = getDoorRange();
                                        const disabled = !open || !close;
                                        return (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const { open, close } = getDoorRange();
                                              const now = Date.now();
                                              const defaultStart = open || "20:00";
                                              let defaultEnd = close || "21:00";
                                              const startMin = parseTimeToMinutes(defaultStart);
                                              const closeMin = parseTimeToMinutes(close);
                                              if (startMin != null && closeMin != null) {
                                                const proposedEnd = startMin + 60;
                                                defaultEnd =
                                                  proposedEnd >= closeMin
                                                    ? close
                                                    : `${String(Math.floor(proposedEnd / 60)).padStart(
                                                        2,
                                                        "0"
                                                      )}:${String(proposedEnd % 60).padStart(2, "0")}`;
                                              }

                                              setTimeTableRooms((prev) =>
                                                prev.map((r) =>
                                                  r.id === room.id
                                                    ? {
                                                        ...r,
                                                        slots: [
                                                          ...r.slots,
                                                          {
                                                            id: `slot-${now}-${r.slots.length}`,
                                                            roomId: room.id,
                                                            startTime: defaultStart,
                                                            endTime: defaultEnd,
                                                            artistName: "",
                                                            billing: "Undercard",
                                                          },
                                                        ],
                                                      }
                                                    : r
                                                )
                                              );
                                            }}
                                            disabled={disabled}
                                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                              disabled
                                                ? "border-slate-700 text-slate-500 cursor-not-allowed"
                                                : "border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800 hover:text-white"
                                            }`}
                                          >
                                            <Plus className="h-3 w-3" />
                                            Add Slot
                                            {disabled && (
                                              <span className="ml-1 text-[10px] text-slate-500">
                                                (set door times first)
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {timeTableRooms.length === 0 && (
                            <p className="text-xs text-slate-400">
                              No rooms yet. Add a room to start configuring lineup slots.
                            </p>
                          )}

                          {(() => {
                            const warnings = getTimeTableWarnings();
                            if (!warnings.length) return null;
                            return (
                              <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3">
                                <p className="mb-1 text-xs font-medium text-yellow-300">
                                  Time Table Warnings
                                </p>
                                <ul className="space-y-1 text-[11px] text-yellow-200 list-disc list-inside">
                                  {warnings.map((w, idx) => (
                                    <li key={idx}>{w}</li>
                                  ))}
                                </ul>
                              </div>
                            );
                          })()}

                          {/* Add Room button */}
                          <div className="pt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const now = Date.now();
                                const newRoom: TimeTableRoom = {
                                  id: `room-${now}`,
                                  name: timeTableRooms.length === 0 ? "Main Room" : `Room ${timeTableRooms.length + 1}`,
                                  isDefault: timeTableRooms.length === 0,
                                  slots: [],
                                };
                                setTimeTableRooms((prev) => [...prev, newRoom]);
                                setSelectedRoomId(newRoom.id);
                              }}
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                              Add Room
                            </button>
                          </div>
                        </div>
                      )}
            </div>
              </div>
            ) : (
              <div className="px-6 pb-4">
                <p className="text-sm text-slate-400">{getSectionSummary("basic")}</p>
              </div>
            )}
          </div>

          {/* SECTION 2: Ticketing (Release-based) */}
          <div id="section-ticketing" className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("ticketing")}
              className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                {expandedSections.has("ticketing") ? (
                  <ChevronUp className="h-5 w-5 text-slate-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-100">
                  Ticketing (Release-based)
                </h2>
                  {!expandedSections.has("ticketing") && (
                    <p className="mt-1 text-xs text-slate-400">
                      {getSectionSummary("ticketing")}
                    </p>
                  )}
                </div>
                {(() => {
                  const status = getSectionStatus("ticketing");
                  return (
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${
                      status === "completed" ? "bg-green-500/20 text-green-400" :
                      status === "missing" ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-slate-700/50 text-slate-400"
                    }`}>
                      {status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                      {status === "missing" && <AlertCircle className="h-3 w-3" />}
                      {status === "not-started" && <Circle className="h-3 w-3" />}
                      {status === "completed" ? "Completed" : status === "missing" ? "Missing fields" : "Not started"}
                    </span>
                  );
                })()}
              </div>
            </button>
            {expandedSections.has("ticketing") ? (
              <div className="p-6 pt-0 space-y-4">
                {/* Sub-accordion: Currency & Total Capacity (default open) */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                    <button
                      type="button"
                    onClick={() => setIsCurrencyCapacityExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isCurrencyCapacityExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">Currency & Total Capacity</span>
                    </div>
                    </button>
                  {isCurrencyCapacityExpanded && (
                    <div className="px-4 pb-4 pt-2">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-medium text-slate-300">
                            Currency *
                          </label>
                          <select
                            value={eventCurrency}
                            onChange={(e) => setEventCurrency(e.target.value as "TRY" | "EUR" | "USD")}
                            className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                          >
                            <option value="TRY">TRY (Turkish Lira)</option>
                            <option value="EUR">EUR (Euro)</option>
                            <option value="USD">USD (US Dollar)</option>
                          </select>
                  </div>
                        <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                            Total Event Capacity *
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={(() => {
                          const venueData = getVenueData(formData.venueName);
                          return venueData?.maxCapacity || undefined;
                        })()}
                            value={totalEventCapacity || ""}
                            onChange={(e) => {
                              const newTotal = e.target.value ? Number(e.target.value) : 0;
                              const venueData = getVenueData(formData.venueName);
                              const maxCapacity = venueData?.maxCapacity;
                              if (maxCapacity && newTotal > maxCapacity) {
                                // Clamp to venue max capacity
                                setTotalEventCapacity(maxCapacity);
                              } else {
                                setTotalEventCapacity(newTotal);
                              }
                            }}
                        required
                            className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                            placeholder="0"
                      />
                      <p className="mt-1 text-xs text-slate-400">
                            Master capacity for paid tickets (distributed across enabled categories)
                      </p>
                      {(() => {
                        const venueData = getVenueData(formData.venueName);
                        if (venueData && totalEventCapacity > venueData.maxCapacity) {
                        return (
                            <p className="mt-1 text-xs text-red-400">
                              ⚠️ Exceeds venue max capacity ({venueData.maxCapacity.toLocaleString()})
                            </p>
                          );
                        }
                        if (venueData && venueData.maxCapacity) {
                          return (
                            <p className="mt-1 text-xs text-slate-500">
                              Venue max capacity: {venueData.maxCapacity.toLocaleString()}
                            </p>
                          );
                        }
                        return null;
                      })()}
                            </div>
                            </div>
                            </div>
                            )}
                    </div>

                {/* Sub-accordion: Optional Categories */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setIsOptionalCategoriesExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isOptionalCategoriesExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">Optional Categories</span>
                    </div>
                  </button>
                  {isOptionalCategoriesExpanded && (
                    <div className="px-4 pb-4 pt-2">
                      <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                      <p className="mb-3 text-xs font-medium text-slate-400 uppercase tracking-wide">
                        Optional Categories
                      </p>
                      <p className="mb-3 text-xs text-slate-500">
                        Normal is always enabled by default. Select additional categories below.
                      </p>
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasVIP}
                            onChange={(e) => handleVIPToggle(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-slate-200">Add VIP</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasBackstage}
                            onChange={(e) => handleBackstageToggle(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-slate-200">Add Backstage</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasGoldenCircle}
                            onChange={(e) => handleGoldenCircleToggle(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-slate-200">Add Golden Circle</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasGuestList}
                            onChange={(e) => handleGuestListToggle(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-slate-200">Guest List</span>
                        </label>
                      </div>
                      </div>
                    </div>
                  )}
                    </div>

                {/* Sub-accordion: Category Capacities */}
                <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setIsCategoryCapacitiesExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isCategoryCapacitiesExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-sm font-medium text-slate-200">Category Capacities</span>
                    </div>
                  </button>
                  {isCategoryCapacitiesExpanded && (
                    <div className="px-4 pb-4 pt-2">
                      <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                        Category Capacities
                        </p>
                        {(() => {
                          const sum = getTotalCategoryCapacity();
                          const isValid = sum <= totalEventCapacity && totalEventCapacity > 0;
                          const exceeds = sum > totalEventCapacity;
                          return (
                            <p className={`text-xs font-medium ${
                              exceeds 
                                ? "text-red-400" 
                                : isValid 
                                  ? "text-green-400" 
                                  : "text-yellow-400"
                            }`}>
                              {exceeds ? (
                                <>⚠️ Sum: {sum.toLocaleString()} / {totalEventCapacity.toLocaleString()} — exceeds Total Event Capacity</>
                              ) : isValid ? (
                                <>✅ Sum: {sum.toLocaleString()} / {totalEventCapacity.toLocaleString()}</>
                              ) : (
                                <>Sum: {sum.toLocaleString()} / {totalEventCapacity.toLocaleString() || 0}</>
                              )}
                            </p>
                          );
                        })()}
                      </div>
                      <p className="mb-3 text-xs text-slate-500">
                        Distribute Total Event Capacity across enabled categories (including Guest List). Sum cannot exceed Total Event Capacity.
                      </p>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                        <div>
                          <label className="mb-2 block text-sm font-medium text-slate-300">
                            Normal Capacity *
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={getMaxCapacityForCategory("normal")}
                            value={categoryCapacities.normal || ""}
                            onChange={(e) => {
                              const newValue = e.target.value ? Number(e.target.value) : 0;
                              const maxValue = getMaxCapacityForCategory("normal");
                              const clampedValue = Math.min(newValue, maxValue);
                              setCategoryCapacities({
                                ...categoryCapacities,
                                normal: clampedValue,
                              });
                            }}
                            required
                            className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                            placeholder="0"
                          />
                        </div>
                        {hasVIP && (
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                              VIP Capacity *
                            </label>
                            <input
                              type="number"
                              min="0"
                              max={getMaxCapacityForCategory("vip")}
                              value={categoryCapacities.vip || ""}
                              onChange={(e) => {
                                const newValue = e.target.value ? Number(e.target.value) : 0;
                                const maxValue = getMaxCapacityForCategory("vip");
                                const clampedValue = Math.min(newValue, maxValue);
                                setCategoryCapacities({
                                  ...categoryCapacities,
                                  vip: clampedValue,
                                });
                              }}
                              required={hasVIP}
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              placeholder="0"
                            />
                          </div>
                        )}
                        {hasBackstage && (
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                              Backstage Capacity *
                            </label>
                            <input
                              type="number"
                              min="0"
                              max={getMaxCapacityForCategory("backstage")}
                              value={categoryCapacities.backstage || ""}
                              onChange={(e) => {
                                const newValue = e.target.value ? Number(e.target.value) : 0;
                                const maxValue = getMaxCapacityForCategory("backstage");
                                const clampedValue = Math.min(newValue, maxValue);
                                setCategoryCapacities({
                                  ...categoryCapacities,
                                  backstage: clampedValue,
                                });
                              }}
                              required={hasBackstage}
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              placeholder="0"
                            />
                          </div>
                        )}
                        {hasGoldenCircle && (
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                              Golden Circle Capacity *
                            </label>
                            <input
                              type="number"
                              min="0"
                              max={getMaxCapacityForCategory("goldenCircle")}
                              value={categoryCapacities.goldenCircle || ""}
                              onChange={(e) => {
                                const newValue = e.target.value ? Number(e.target.value) : 0;
                                const maxValue = getMaxCapacityForCategory("goldenCircle");
                                const clampedValue = Math.min(newValue, maxValue);
                                setCategoryCapacities({
                                  ...categoryCapacities,
                                  goldenCircle: clampedValue,
                                });
                              }}
                              required={hasGoldenCircle}
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              placeholder="0"
                            />
                          </div>
                        )}
                            {hasGuestList && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                              Guest List Capacity *
                      </label>
                      <input
                        type="number"
                        min="0"
                              max={getMaxCapacityForCategory("guestList")}
                              value={categoryCapacities.guestList || ""}
                            onChange={(e) => {
                              const newValue = e.target.value ? Number(e.target.value) : 0;
                                const maxValue = getMaxCapacityForCategory("guestList");
                                const clampedValue = Math.min(newValue, maxValue);
                                setCategoryCapacities({
                                  ...categoryCapacities,
                                  guestList: clampedValue,
                              });
                            }}
                              required={hasGuestList}
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                            placeholder="0"
                          />
                            <p className="mt-1 text-xs text-slate-500">
                              Counts toward total capacity (free / not included in revenue).
                            </p>
                      </div>
                    )}
                                </div>
                                  </div>
                  </div>
                )}
              </div>


              <div className="space-y-4">
                {(ticketingCategories || []).map((category) => {
                if (!category || !category.id) return null;
                const isExpanded = expandedCategories.has(category.id);
                return (
                  <div
                    key={category.id}
                    className="rounded-lg border border-slate-800/70 bg-slate-900/60 overflow-hidden"
                  >
                    {/* Category Header */}
                    <div className="flex items-center justify-between p-4 border-b border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => category.id && toggleCategoryExpanded(category.id)}
                        className="flex items-center gap-3 flex-1 text-left"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-5 w-5 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-5 w-5 text-slate-400" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-base font-semibold text-slate-100">
                              {category.id?.startsWith("category-golden-circle-") ? "Golden Circle" :
                               category.categoryType || "Unknown"}
                            </h3>
                            <span className="text-xs text-slate-400">
                              {(category.releases?.length || 0)} release
                              {(category.releases?.length || 0) !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Allocated: {getCategoryAllocatedCapacity(category).toLocaleString()} / {(() => {
                              const categoryCapacity = 
                                category.categoryType === "Normal" ? (categoryCapacities.normal || 0) :
                                category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
                                category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
                                category.id?.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
                                0;
                              return categoryCapacity.toLocaleString();
                            })()}
                          </p>
                        </div>
                      </button>
                      {category.categoryType !== "Normal" && (
                        <button
                          type="button"
                          onClick={() => {
                            handleDeleteCategory(category.id);
                            // Update toggle states for new categories
                            if (category.id.startsWith("category-golden-circle-")) {
                              setHasGoldenCircle(false);
                            }
                          }}
                          className="rounded-lg border border-red-500/30 bg-red-500/20 p-2 text-red-400 transition hover:bg-red-500/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Category Content */}
                    {isExpanded && (
                      <div className="p-4 space-y-4">
                        {/* Releases List */}
                        <div>
                          <p className="text-xs text-slate-400 mb-4">
                            Configure releases with price, capacity, dates, and transition logic. Releases are created in order (top to bottom).
                          </p>

                          {category.releases.length === 0 ? (
                          <div className="py-8 text-center text-slate-400 text-sm">
                            No releases. Click "Add another release" below to create one.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(category.releases || []).map((release, index) => {
                              if (!release || !release.id) return null;
                              return (
                              <div
                                key={release.id}
                                className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4"
                              >
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
                                  {/* Release Name */}
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">
                                      Release Name *
                                    </label>
                                    <select
                                      value={release.releaseType}
                                      onChange={(e) =>
                                        handleUpdateRelease(category.id, release.id, {
                                          releaseType: e.target.value as any,
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    >
                                      {RELEASE_ORDER.map((rt) => (
                                        <option key={rt} value={rt}>
                                          {rt}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  {/* Price */}
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">
                                      Price *
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={release.price || ""}
                                      onChange={(e) =>
                                        handleUpdateRelease(category.id, release.id, {
                                          price: e.target.value
                                            ? Number(e.target.value)
                                            : 0,
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                      placeholder="0.00"
                                    />
                                  </div>

                                  {/* Capacity */}
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">
                                      Capacity *
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      max={(() => {
                                        const categoryCapacity = 
                                          category.categoryType === "Normal" ? categoryCapacities.normal :
                                          category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
                                          category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
                                          category.id.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
                                          0;
                                        const otherReleasesTotal = category.releases
                                          .filter((r) => r.id !== release.id)
                                          .reduce((sum, r) => sum + (r.capacity || 0), 0);
                                        return Math.max(0, categoryCapacity - otherReleasesTotal);
                                      })()}
                                      value={release.capacity || ""}
                                      onChange={(e) => {
                                        const newCapacity = e.target.value ? Number(e.target.value) : 0;
                                        handleUpdateRelease(category.id, release.id, {
                                          capacity: newCapacity,
                                        });
                                      }}
                                      disabled={(() => {
                                        const categoryCapacity = 
                                          category.categoryType === "Normal" ? categoryCapacities.normal :
                                          category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
                                          category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
                                          category.id.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
                                          0;
                                        return categoryCapacity === 0 || categoryCapacity === undefined;
                                      })()}
                                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                      placeholder="0"
                                    />
                                    {(() => {
                                      const categoryCapacity = 
                                        category.categoryType === "Normal" ? (categoryCapacities.normal || 0) :
                                        category.categoryType === "VIP" ? (categoryCapacities.vip || 0) :
                                        category.categoryType === "Backstage" ? (categoryCapacities.backstage || 0) :
                                        category.id?.startsWith("category-golden-circle-") ? (categoryCapacities.goldenCircle || 0) :
                                        0;
                                      const otherReleasesTotal = (category.releases || [])
                                        .filter((r) => r?.id !== release?.id)
                                        .reduce((sum, r) => sum + (r?.capacity || 0), 0);
                                      const remaining = Math.max(0, categoryCapacity - otherReleasesTotal);
                                      
                                      if (categoryCapacity === 0 || categoryCapacity === undefined) {
                                        return (
                                          <p className="mt-1 text-xs text-red-400">
                                            Set category capacity first
                                          </p>
                                        );
                                      }
                                      
                                      return (
                                        <p className="mt-1 text-xs text-slate-500">
                                          Remaining capacity: {remaining.toLocaleString()} tickets
                                        </p>
                                      );
                                    })()}
                                  </div>

                                  {/* Start Date */}
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">
                                      Start Date
                                    </label>
                                    <input
                                      type="date"
                                      value={release.startDate || ""}
                                      onChange={(e) =>
                                        handleUpdateRelease(category.id, release.id, {
                                          startDate: e.target.value || undefined,
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>

                                  {/* End Date */}
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-400">
                                      End Date
                                    </label>
                                    <input
                                      type="date"
                                      value={release.endDate || ""}
                                      onChange={(e) =>
                                        handleUpdateRelease(category.id, release.id, {
                                          endDate: e.target.value || undefined,
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-xs text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                    />
                                  </div>

                                  {/* Actions */}
                                  <div className="flex items-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteRelease(category.id, release.id)
                                      }
                                      className="rounded-lg border border-red-500/30 bg-red-500/20 p-2 text-red-400 transition hover:bg-red-500/30"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>

                                {/* Auto Switch Rule */}
                                <div className="mt-4">
                                  <label className="mb-2 block text-xs font-medium text-slate-400">
                                    Auto Switch Rule
                                  </label>
                                  <div className="flex gap-4">
                                    {(
                                      [
                                        { value: "by-date", label: "DATE_BASED" },
                                        { value: "by-capacity", label: "CAPACITY_BASED" },
                                        { value: "whichever-first", label: "WHICHEVER_FIRST" },
                                      ] as { value: ReleaseTransitionLogic; label: string }[]
                                    ).map((option) => (
                                      <label
                                        key={option.value}
                                        className="flex items-center gap-2 cursor-pointer"
                                      >
                                        <input
                                          type="radio"
                                          name={`transition-${category.id}-${release.id}`}
                                          value={option.value}
                                          checked={release.transitionLogic === option.value}
                                          onChange={() =>
                                            handleUpdateRelease(category.id, release.id, {
                                              transitionLogic: option.value,
                                            })
                                          }
                                          className="h-3 w-3 border-slate-700 bg-slate-950/50 text-slate-100 focus:ring-2 focus:ring-slate-700 focus:ring-offset-0"
                                        />
                                        <span className="text-xs text-slate-300">
                                          {option.label}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                            })}
                          </div>
                        )}

                          {/* Add Release CTA - Below releases list */}
                          <div className="pt-2 border-t border-slate-800/70">
                            <button
                              type="button"
                              onClick={() => handleAddRelease(category.id)}
                              className="flex items-center gap-2 w-full justify-center rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white hover:border-slate-700"
                            >
                              <Plus className="h-4 w-4" />
                              Add another release
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
              </div>
            ) : (
              <div className="px-6 pb-4">
                <p className="text-sm text-slate-400">{getSectionSummary("ticketing")}</p>
              </div>
            )}
          </div>

          {/* SECTION 3: Guest List */}
          <div id="section-guest-list" className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("guest-list")}
              className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                {expandedSections.has("guest-list") ? (
                  <ChevronUp className="h-5 w-5 text-slate-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-100">
                    Guest List
                </h2>
                  {!expandedSections.has("guest-list") && (
                    <p className="mt-1 text-xs text-slate-400">
                      {getSectionSummary("guest-list")}
                    </p>
                  )}
                </div>
                {(() => {
                  const status = getSectionStatus("guest-list");
                  return (
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${
                      status === "completed" ? "bg-green-500/20 text-green-400" :
                      status === "missing" ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-slate-700/50 text-slate-400"
                    }`}>
                      {status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                      {status === "missing" && <AlertCircle className="h-3 w-3" />}
                      {status === "not-started" && <Circle className="h-3 w-3" />}
                      {status === "completed" ? "Completed" : status === "missing" ? "Missing fields" : "Not started"}
                    </span>
                  );
                })()}
              </div>
            </button>
            {expandedSections.has("guest-list") ? (
              <div className="p-6 pt-0 space-y-4">
                {!hasGuestList ? (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                    <p className="text-sm text-slate-400">
                      Enable "Guest List" in Optional Categories above to configure guest list allocations.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Sub-accordion: Category Allocations */}
                    <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                      <button
                        type="button"
                        onClick={() => setIsGuestListAllocationsExpanded((prev) => !prev)}
                        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-900/70 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {isGuestListAllocationsExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                          <span className="text-sm font-medium text-slate-200">Category Allocations</span>
                          <span className="text-xs text-slate-400">
                            ({(() => {
                              const allocated = (guestListAllocations.normal || 0) + (guestListAllocations.vip || 0) + (guestListAllocations.backstage || 0) + (guestListAllocations.goldenCircle || 0);
                              const total = categoryCapacities.guestList || 0;
                              return total > 0 ? `${allocated.toLocaleString()} / ${total.toLocaleString()}` : `${allocated.toLocaleString()} allocated`;
                            })()})
                          </span>
                        </div>
                      </button>
                      {isGuestListAllocationsExpanded && (
                        <div className="px-4 pb-4 pt-2">
                          <p className="mb-4 text-xs text-slate-400">
                            Distribute Guest List Capacity ({categoryCapacities.guestList || 0}) across enabled ticket categories. Guest allocations must not exceed category capacity.
                          </p>
                          <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                        
                        <div className="space-y-4">
                          {/* Normal - always present */}
              <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                              Normal
                </label>
                    <input
                    type="number"
                    min="0"
                              max={categoryCapacities.normal || 0}
                              value={guestListAllocations.normal || ""}
                              onChange={(e) => {
                                const value = e.target.value ? Number(e.target.value) : 0;
                                setGuestListAllocations({
                                  ...guestListAllocations,
                                  normal: value,
                                });
                              }}
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                              placeholder="0"
                  />
              </div>

                          {/* VIP */}
                          {hasVIP && (
                <div>
                              <label className="mb-2 block text-sm font-medium text-slate-300">
                                VIP
                  </label>
                  <input
                    type="number"
                    min="0"
                                max={categoryCapacities.vip || 0}
                                value={guestListAllocations.vip || ""}
                                onChange={(e) => {
                                  const value = e.target.value ? Number(e.target.value) : 0;
                                  setGuestListAllocations({
                                    ...guestListAllocations,
                                    vip: value,
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                                placeholder="0"
                  />
                </div>
            )}

                          {/* Backstage */}
                          {hasBackstage && (
                <div>
                              <label className="mb-2 block text-sm font-medium text-slate-300">
                                Backstage
                  </label>
                  <input
                    type="number"
                    min="0"
                                max={categoryCapacities.backstage || 0}
                                value={guestListAllocations.backstage || ""}
                                onChange={(e) => {
                                  const value = e.target.value ? Number(e.target.value) : 0;
                                  setGuestListAllocations({
                                    ...guestListAllocations,
                                    backstage: value,
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                  />
                </div>
            )}

                          {/* Golden Circle */}
                          {hasGoldenCircle && (
                <div>
                              <label className="mb-2 block text-sm font-medium text-slate-300">
                                Golden Circle
                  </label>
                  <input
                    type="number"
                    min="0"
                                max={categoryCapacities.goldenCircle || 0}
                                value={guestListAllocations.goldenCircle || ""}
                                onChange={(e) => {
                                  const value = e.target.value ? Number(e.target.value) : 0;
                                  setGuestListAllocations({
                                    ...guestListAllocations,
                                    goldenCircle: value,
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  placeholder="0"
                  />
                </div>
                          )}


                          {/* Live Totals */}
                          {(() => {
                            const guestListTotal = categoryCapacities.guestList || 0;
                            const allocated = 
                              (guestListAllocations.normal || 0) +
                              (guestListAllocations.vip || 0) +
                              (guestListAllocations.backstage || 0) +
                              (guestListAllocations.goldenCircle || 0);
                            
                            // Check if any category has over-allocation
                            const normalOver = (guestListAllocations.normal || 0) > (categoryCapacities.normal || 0);
                            const vipOver = hasVIP && (guestListAllocations.vip || 0) > (categoryCapacities.vip || 0);
                            const backstageOver = hasBackstage && (guestListAllocations.backstage || 0) > (categoryCapacities.backstage || 0);
                            const goldenCircleOver = hasGoldenCircle && (guestListAllocations.goldenCircle || 0) > (categoryCapacities.goldenCircle || 0);
                            const isOverAllocated = normalOver || vipOver || backstageOver || goldenCircleOver;
                            const exceedsTotal = guestListTotal > 0 && allocated > guestListTotal;
                            
                            return (
                              <div className="mt-4 pt-4 border-t border-slate-800/70">
                                <div className="space-y-2 text-sm">
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-400">Allocated:</span>
                                    <span className={`font-medium ${exceedsTotal || isOverAllocated ? "text-red-400" : "text-slate-200"}`}>
                                      {allocated.toLocaleString()} / {guestListTotal.toLocaleString()}
                                    </span>
              </div>
                                  {guestListTotal > 0 && allocated < guestListTotal && (
                                    <div className="flex items-center justify-between">
                                      <span className="text-slate-400">Remaining:</span>
                                      <span className="text-yellow-400 font-medium">
                                        {(guestListTotal - allocated).toLocaleString()}
                                      </span>
            </div>
                                  )}
                                  {exceedsTotal && (
                                    <p className="mt-2 text-xs text-red-400">
                                      ⚠️ Allocated ({allocated.toLocaleString()}) exceeds Guest List Capacity ({guestListTotal.toLocaleString()}). Please reduce allocations.
                                    </p>
                                  )}
                                  {isOverAllocated && (
                                    <p className="mt-2 text-xs text-red-400">
                                      ⚠️ Some category guest allocations exceed category capacity. Please adjust allocations.
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Guest List Distribution / Allocations Ledger */}
                    {hasGuestList && (
                      <div className="rounded-lg border border-slate-800/70 bg-slate-950/50">
                        <div className="px-4 py-3 border-b border-slate-800/70">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-200">Guest Distribution</h3>
                              <p className="text-xs text-slate-400 mt-0.5">
                                Track individual recipients and their guest spot allocations
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsAddingGuestDistribution(true)}
                              className="flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add Allocation
                            </button>
                          </div>
                        </div>

                        {/* Live Remaining Counts */}
                        {(() => {
                          const normalAllocated = guestListDistributions
                            .filter(d => d.category === "Normal")
                            .reduce((sum, d) => sum + d.quantity, 0);
                          const normalTotal = guestListAllocations.normal || 0;
                          const normalRemaining = normalTotal - normalAllocated;

                          const vipAllocated = guestListDistributions
                            .filter(d => d.category === "VIP")
                            .reduce((sum, d) => sum + d.quantity, 0);
                          const vipTotal = guestListAllocations.vip || 0;
                          const vipRemaining = vipTotal - vipAllocated;

                          const backstageAllocated = guestListDistributions
                            .filter(d => d.category === "Backstage")
                            .reduce((sum, d) => sum + d.quantity, 0);
                          const backstageTotal = guestListAllocations.backstage || 0;
                          const backstageRemaining = backstageTotal - backstageAllocated;

                          const goldenCircleAllocated = guestListDistributions
                            .filter(d => d.category === "Golden Circle")
                            .reduce((sum, d) => sum + d.quantity, 0);
                          const goldenCircleTotal = guestListAllocations.goldenCircle || 0;
                          const goldenCircleRemaining = goldenCircleTotal - goldenCircleAllocated;

                          const totalAllocated = normalAllocated + vipAllocated + backstageAllocated + goldenCircleAllocated;
                          const totalCapacity = (categoryCapacities.guestList || 0);
                          const totalRemaining = totalCapacity - totalAllocated;

                          return (
                            <div className="px-4 py-3 border-b border-slate-800/70 bg-slate-900/30">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                <div>
                                  <span className="text-slate-400">Normal:</span>
                                  <span className={`ml-1 font-medium ${normalRemaining < 0 ? "text-red-400" : normalRemaining === 0 ? "text-yellow-400" : "text-slate-200"}`}>
                                    {normalAllocated} / {normalTotal} (remaining {normalRemaining})
                                  </span>
                                </div>
                                {hasVIP && (
                                  <div>
                                    <span className="text-slate-400">VIP:</span>
                                    <span className={`ml-1 font-medium ${vipRemaining < 0 ? "text-red-400" : vipRemaining === 0 ? "text-yellow-400" : "text-slate-200"}`}>
                                      {vipAllocated} / {vipTotal} (remaining {vipRemaining})
                                    </span>
                                  </div>
                                )}
                                {hasBackstage && (
                                  <div>
                                    <span className="text-slate-400">Backstage:</span>
                                    <span className={`ml-1 font-medium ${backstageRemaining < 0 ? "text-red-400" : backstageRemaining === 0 ? "text-yellow-400" : "text-slate-200"}`}>
                                      {backstageAllocated} / {backstageTotal} (remaining {backstageRemaining})
                                    </span>
                                  </div>
                                )}
                                {hasGoldenCircle && (
                                  <div>
                                    <span className="text-slate-400">Golden Circle:</span>
                                    <span className={`ml-1 font-medium ${goldenCircleRemaining < 0 ? "text-red-400" : goldenCircleRemaining === 0 ? "text-yellow-400" : "text-slate-200"}`}>
                                      {goldenCircleAllocated} / {goldenCircleTotal} (remaining {goldenCircleRemaining})
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="mt-2 pt-2 border-t border-slate-800/50">
                                <span className="text-slate-400">Total Allocated:</span>
                                <span className={`ml-1 font-semibold ${totalRemaining < 0 ? "text-red-400" : totalRemaining === 0 ? "text-yellow-400" : "text-slate-200"}`}>
                                  {totalAllocated} / {totalCapacity} (remaining {totalRemaining})
                                </span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Search/Filter */}
                        {guestListDistributions.length > 0 && (
                          <div className="px-4 py-3 border-b border-slate-800/70">
                            <input
                              type="text"
                              value={guestListDistributionSearch}
                              onChange={(e) => setGuestListDistributionSearch(e.target.value)}
                              placeholder="Search by name, type, or category..."
                              className="w-full rounded-lg border border-slate-800/70 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                            />
                          </div>
                        )}

                        {/* Add/Edit Form */}
                        {(isAddingGuestDistribution || editingGuestDistributionId) && (
                          <GuestDistributionForm
                            entry={editingGuestDistributionId ? guestListDistributions.find(e => e.id === editingGuestDistributionId) : undefined}
                            guestListAllocations={guestListAllocations}
                            guestListDistributions={guestListDistributions}
                            hasVIP={hasVIP}
                            hasBackstage={hasBackstage}
                            hasGoldenCircle={hasGoldenCircle}
                            onSave={(entry) => {
                              if (editingGuestDistributionId) {
                                setGuestListDistributions(prev => prev.map(e => e.id === editingGuestDistributionId ? entry : e));
                                setEditingGuestDistributionId(null);
                              } else {
                                setGuestListDistributions(prev => [...prev, entry]);
                                setIsAddingGuestDistribution(false);
                              }
                            }}
                            onCancel={() => {
                              setIsAddingGuestDistribution(false);
                              setEditingGuestDistributionId(null);
                            }}
                          />
                        )}

                        {/* Distribution Table */}
                        {guestListDistributions.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead className="bg-slate-900/50 border-b border-slate-800/70">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-slate-300">Recipient Type</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-slate-300">Name</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-slate-300">Category</th>
                                  <th className="px-4 py-2 text-right text-xs font-medium text-slate-300">Quantity</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-slate-300">Status</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-slate-300">Notes</th>
                                  <th className="px-4 py-2 text-right text-xs font-medium text-slate-300">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/50">
                                {guestListDistributions
                                  .filter(entry => {
                                    if (!guestListDistributionSearch) return true;
                                    const search = guestListDistributionSearch.toLowerCase();
                                    return entry.name.toLowerCase().includes(search) ||
                                           entry.recipientType.toLowerCase().includes(search) ||
                                           entry.category.toLowerCase().includes(search);
                                  })
                                  .map((entry) => (
                                    <tr key={entry.id} className="hover:bg-slate-900/30">
                                      <td className="px-4 py-2 text-slate-300">{entry.recipientType}</td>
                                      <td className="px-4 py-2 text-slate-200 font-medium">{entry.name}</td>
                                      <td className="px-4 py-2 text-slate-300">{entry.category}</td>
                                      <td className="px-4 py-2 text-right text-slate-200 font-medium tabular-nums">{entry.quantity}</td>
                                      <td className="px-4 py-2">
                                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                          entry.status === "Confirmed" ? "bg-green-500/20 text-green-400" :
                                          entry.status === "Used" ? "bg-blue-500/20 text-blue-400" :
                                          "bg-yellow-500/20 text-yellow-400"
                                        }`}>
                                          {entry.status}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2 text-slate-400 text-xs max-w-xs truncate" title={entry.notes}>
                                        {entry.notes || "-"}
                                      </td>
                                      <td className="px-4 py-2 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                          <button
                                            type="button"
                                            onClick={() => setEditingGuestDistributionId(entry.id)}
                                            className="text-blue-400 hover:text-blue-300 transition text-xs"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setGuestListDistributions(prev => prev.filter(e => e.id !== entry.id))}
                                            className="text-red-400 hover:text-red-300 transition text-xs"
                                          >
                                            Delete
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="px-4 py-8 text-center">
                            <p className="text-sm text-slate-400">No guest allocations yet. Click "Add Allocation" to get started.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="px-6 pb-4">
                <p className="text-sm text-slate-400">{getSectionSummary("guest-list")}</p>
              </div>
            )}
          </div>

          {/* SECTION 4: Platforms / Distribution */}
          <div id="section-platforms" className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("platforms")}
              className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                {expandedSections.has("platforms") ? (
                  <ChevronUp className="h-5 w-5 text-slate-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-100">
                    Platforms / Distribution
                </h2>
                  {!expandedSections.has("platforms") && (
                    <p className="mt-1 text-xs text-slate-400">
                      {getSectionSummary("platforms")}
                    </p>
                  )}
                </div>
                {(() => {
                  const status = getSectionStatus("platforms");
                  return (
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${
                      status === "completed" ? "bg-green-500/20 text-green-400" :
                      status === "missing" ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-slate-700/50 text-slate-400"
                    }`}>
                      {status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                      {status === "missing" && <AlertCircle className="h-3 w-3" />}
                      {status === "not-started" && <Circle className="h-3 w-3" />}
                      {status === "completed" ? "Completed" : status === "missing" ? "Missing fields" : "Not started"}
                    </span>
                  );
                })()}
              </div>
            </button>
            {expandedSections.has("platforms") ? (
              <div className="p-6 pt-0">
                <p className="mb-4 text-sm text-slate-400">
                  Select platforms where tickets will be sold and allocate capacity per platform and category.
                </p>

                <div className="space-y-6">
                  {/* Platform Selection */}
              <div>
                    <label className="mb-3 block text-sm font-medium text-slate-300">
                      Ticket Platforms
                </label>
                    <div className="space-y-3">
                      <label className="flex items-center gap-3">
                <input
                          type="checkbox"
                          checked={formData.platforms.eventix}
                          onChange={() => handlePlatformChange("eventix")}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-200">Eventix</span>
                </label>

                      <label className="flex items-center gap-3">
                <input
                          type="checkbox"
                          checked={formData.platforms.xceed}
                          onChange={() => handlePlatformChange("xceed")}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-200">Xceed</span>
                </label>

                      <label className="flex items-center gap-3">
                <input
                          type="checkbox"
                          checked={formData.platforms.raOther}
                          onChange={() => handlePlatformChange("raOther")}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-200">
                          Resident Advisor / Other
                        </span>
                </label>
              </div>
              </div>

                  {/* Capacity Allocation per Platform - Card-Based Layout */}
                  {(() => {
                    const enabledPlatforms = [
                      { key: "eventix", name: "Eventix", enabled: formData.platforms.eventix },
                      { key: "xceed", name: "Xceed", enabled: formData.platforms.xceed },
                      { key: "raOther", name: "Resident Advisor / Other", enabled: formData.platforms.raOther },
                    ].filter(p => p.enabled);

                    if (enabledPlatforms.length === 0) {
                      return (
                        <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                          <p className="text-sm text-slate-400">
                            Select at least one platform to configure capacity allocation.
                          </p>
                        </div>
                      );
                    }

                    // Get enabled categories (used for calculations)
                    const enabledCategories = [
                      { key: "normal", name: "Normal", enabled: true, capacity: categoryCapacities.normal || 0 },
                      { key: "vip", name: "VIP", enabled: hasVIP, capacity: categoryCapacities.vip || 0 },
                      { key: "backstage", name: "Backstage", enabled: hasBackstage, capacity: categoryCapacities.backstage || 0 },
                      { key: "goldenCircle", name: "Golden Circle", enabled: hasGoldenCircle, capacity: categoryCapacities.goldenCircle || 0 },
                    ].filter(cat => cat.enabled);

                    // Calculate total sellable capacity (sum of all category capacities)
                    const totalSellableCapacity = enabledCategories.reduce((sum, cat) => sum + cat.capacity, 0);

                    // Sort platforms by allocation (primary platform first)
                    const platformsWithTotals = enabledPlatforms.map((platform) => {
                      const platformKey = platform.key;
                      const platformCaps = platformCapacities[platformKey] || {};
                      const platformTotal = enabledCategories.reduce((sum, cat) => {
                        return sum + (platformCaps[cat.key as keyof typeof platformCaps] || 0);
                      }, 0);
                      return { ...platform, total: platformTotal };
                    }).sort((a, b) => b.total - a.total);

                    // Calculate remaining capacity across all platforms
                    const totalAllocated = platformsWithTotals.reduce((sum, p) => sum + p.total, 0);
                    const remainingCapacity = Math.max(0, totalSellableCapacity - totalAllocated);

                    return (
                      <div className="space-y-4">
                        {/* Platform Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {platformsWithTotals.map((platform, idx) => {
                            const platformKey = platform.key;
                            const platformCaps = platformCapacities[platformKey] || {};
                            const isExpanded = expandedPlatform === platformKey;
                            const platformTotal = platform.total;
                            const platformData = findPlatformById(platformKey === "raOther" ? "resident-advisor" : platformKey);

                            // Calculate percentage of total capacity
                            const capacityPercentage = totalSellableCapacity > 0 
                              ? Math.round((platformTotal / totalSellableCapacity) * 100) 
                              : 0;

                            // Determine if this is the primary platform (highest allocation)
                            const isPrimary = idx === 0 && platformTotal > 0;

                            return (
                              <div
                                key={platformKey}
                                className={`rounded-lg border overflow-hidden transition-all ${
                                  isPrimary && platformTotal > 0
                                    ? "border-blue-500/50 bg-blue-950/10 shadow-lg shadow-blue-500/10"
                                    : "border-slate-800/70 bg-slate-950/50"
                                }`}
                              >
                                {/* Card Header */}
                                <div className="p-4 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <h3 className="text-sm font-semibold text-slate-200">
                                        {platform.name}
                                      </h3>
                                      {isPrimary && platformTotal > 0 && (
                                        <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-medium">
                                          Primary
                                        </span>
                                      )}
              </div>
                                    {platformData && (
                                      <span className="text-xs text-slate-400">
                                        {platformData.commissionRate}% commission
                                      </span>
                                    )}
            </div>

                                  {/* Progress Bar */}
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-slate-400">Capacity Allocated</span>
                                      <span className="text-slate-200 font-medium tabular-nums">
                                        {platformTotal.toLocaleString()} / {totalSellableCapacity.toLocaleString()}
                                      </span>
              </div>
                                    <div className="h-2 bg-slate-800/50 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full transition-all ${
                                          isPrimary && platformTotal > 0
                                            ? "bg-blue-500"
                                            : "bg-slate-600"
                                        }`}
                                        style={{ width: `${Math.min(capacityPercentage, 100)}%` }}
                                      />
              </div>
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-slate-500">{capacityPercentage}% of total</span>
                                      {platformTotal === 0 && (
                                        <span className="text-yellow-400">Not allocated</span>
            )}
                                    </div>
                                  </div>
          </div>

                                {/* Expandable Details */}
            <button
              type="button"
                                  onClick={() => setExpandedPlatform(isExpanded ? null : platformKey)}
                                  className="w-full px-4 py-2.5 border-t border-slate-800/50 bg-slate-900/30 hover:bg-slate-900/50 transition-colors flex items-center justify-between text-xs text-slate-400"
                                >
                                  <span>Configure allocation</span>
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
            </button>

                                {isExpanded && (
                                  <div className="p-4 pt-3 border-t border-slate-800/50 bg-slate-900/20 space-y-3">
                                    {enabledCategories.map((category) => {
                                      const categoryKey = category.key;
                                      const currentValue = platformCaps[categoryKey as keyof typeof platformCaps] || 0;
                                      const categoryCapacity = category.capacity;

                                      // Calculate total allocated for this category across all platforms
                                      const totalAllocatedForCategory = Object.keys(platformCapacities).reduce((sum, pKey) => {
                                        const pCaps = platformCapacities[pKey] || {};
                                        return sum + (pCaps[categoryKey as keyof typeof pCaps] || 0);
                                      }, 0);

                                      // Calculate remaining capacity (excluding current platform's allocation)
                                      const remainingForCategory = Math.max(0, categoryCapacity - (totalAllocatedForCategory - currentValue));

                                      const exceedsCategoryCapacity = currentValue > categoryCapacity;

                                      return (
                                        <div key={categoryKey}>
                <label
                                            htmlFor={`platform-${platformKey}-${categoryKey}`}
                                            className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                                            {category.name}
                </label>
                <input
                  type="number"
                                            id={`platform-${platformKey}-${categoryKey}`}
                                            value={currentValue || ""}
                                            onChange={(e) => {
                                              const inputValue = e.target.value === "" ? "" : parseInt(e.target.value);
                                              if (inputValue === "") {
                                                setPlatformCapacities((prev) => ({
                                                  ...prev,
                                                  [platformKey]: {
                                                    ...prev[platformKey],
                                                    [categoryKey]: 0,
                                                  },
                                                }));
                                                return;
                                              }
                                              if (isNaN(inputValue as number) || inputValue < 0) return;
                                              
                                              const maxAllowed = Math.min(categoryCapacity, remainingForCategory);
                                              const cappedValue = Math.min(inputValue as number, maxAllowed);
                                              
                                              setPlatformCapacities((prev) => ({
                                                ...prev,
                                                [platformKey]: {
                                                  ...prev[platformKey],
                                                  [categoryKey]: cappedValue,
                                                },
                                              }));
                                            }}
                                            onBlur={(e) => {
                                              if (e.target.value === "") {
                                                setPlatformCapacities((prev) => ({
                                                  ...prev,
                                                  [platformKey]: {
                                                    ...prev[platformKey],
                                                    [categoryKey]: 0,
                                                  },
                                                }));
                                              } else {
                                                const inputValue = parseInt(e.target.value);
                                                if (!isNaN(inputValue) && inputValue >= 0) {
                                                  const maxAllowed = Math.min(categoryCapacity, remainingForCategory);
                                                  const clampedValue = Math.min(inputValue, maxAllowed);
                                                  if (clampedValue !== inputValue) {
                                                    setPlatformCapacities((prev) => ({
                                                      ...prev,
                                                      [platformKey]: {
                                                        ...prev[platformKey],
                                                        [categoryKey]: clampedValue,
                                                      },
                                                    }));
                                                  }
                                                }
                                              }
                                            }}
                  min="0"
                                            max={categoryCapacity}
                                            className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                                              exceedsCategoryCapacity
                                                ? "border-red-500/70 bg-red-950/20 focus:border-red-500 focus:ring-red-500"
                                                : "border-slate-800/70 bg-slate-950/50 focus:border-slate-700 focus:ring-slate-700"
                                            }`}
                                            placeholder="0"
                                          />
                                          {exceedsCategoryCapacity ? (
                                            <p className="mt-1 text-xs text-red-400">
                                              ⚠️ Exceeds category capacity ({categoryCapacity.toLocaleString()})
                                            </p>
                                          ) : (
                                            <p className="mt-1 text-xs text-slate-500">
                                              Remaining: {remainingForCategory.toLocaleString()} / {categoryCapacity.toLocaleString()} max
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
              </div>

                        {/* Remaining Capacity Summary */}
                        {totalSellableCapacity > 0 && (
                          <div className="rounded-lg border border-slate-800/70 bg-slate-950/50 p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-slate-300">Remaining Capacity</p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  Available for allocation across platforms
                                </p>
              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-slate-100 tabular-nums">
                                  {remainingCapacity.toLocaleString()}
                                </p>
                                <p className="text-xs text-slate-400">
                                  of {totalSellableCapacity.toLocaleString()} total
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Allocation Summary - Informational Only */}
                        {(() => {
                          const enabledCategories = [
                            { key: "normal", name: "Normal", enabled: true },
                            { key: "vip", name: "VIP", enabled: hasVIP },
                            { key: "backstage", name: "Backstage", enabled: hasBackstage },
                            { key: "goldenCircle", name: "Golden Circle", enabled: hasGoldenCircle },
                          ].filter(cat => cat.enabled);

                          const categoryTotals = enabledCategories.map((cat) => {
                            const totalAllocated = Object.keys(platformCapacities).reduce((sum, pKey) => {
                              const pCaps = platformCapacities[pKey] || {};
                              return sum + (pCaps[cat.key as keyof typeof pCaps] || 0);
                            }, 0);
                            const categoryCapacity = categoryCapacities[cat.key as keyof typeof categoryCapacities] || 0;
                            return {
                              name: cat.name,
                              allocated: totalAllocated,
                              capacity: categoryCapacity,
                              remaining: Math.max(0, categoryCapacity - totalAllocated),
                            };
                          });

                          return (
                            <div className="rounded-lg border border-slate-800/70 bg-slate-900/30 p-4">
                              <h4 className="mb-3 text-sm font-medium text-slate-300">
                                Allocation Summary
                              </h4>
                              <div className="space-y-2">
                                {categoryTotals.map((cat) => (
                                  <div
                                    key={cat.name}
                                    className="flex items-center justify-between text-xs"
                                  >
                                    <span className="text-slate-400">{cat.name}:</span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-slate-200">
                                        {cat.allocated.toLocaleString()}
                                      </span>
                                      <span className="text-slate-500">/</span>
                                      <span className="text-slate-300">{cat.capacity.toLocaleString()}</span>
                                      <span className="text-slate-500">
                                        ({cat.remaining.toLocaleString()} remaining)
                                      </span>
              </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
            </div>
              </div>
            ) : (
              <div className="px-6 pb-4">
                <p className="text-sm text-slate-400">{getSectionSummary("platforms")}</p>
              </div>
            )}
          </div>

          {/* SECTION 5: Ownership */}
          <div id="section-ownership" className="rounded-xl border border-slate-800/70 bg-slate-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("ownership")}
              className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                {expandedSections.has("ownership") ? (
                  <ChevronUp className="h-5 w-5 text-slate-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-100">
                  Ownership
                </h2>
                  {!expandedSections.has("ownership") && (
                    <p className="mt-1 text-xs text-slate-400">
                      {getSectionSummary("ownership")}
                    </p>
                  )}
                </div>
                {(() => {
                  const status = getSectionStatus("ownership");
                  return (
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${
                      status === "completed" ? "bg-green-500/20 text-green-400" :
                      status === "missing" ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-slate-700/50 text-slate-400"
                    }`}>
                      {status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                      {status === "missing" && <AlertCircle className="h-3 w-3" />}
                      {status === "not-started" && <Circle className="h-3 w-3" />}
                      {status === "completed" ? "Completed" : status === "missing" ? "Missing fields" : "Not started"}
                    </span>
                  );
                })()}
              </div>
            </button>
            {expandedSections.has("ownership") ? (
              <div className="p-6 pt-0">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="eventManager"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Event Manager *
                </label>
                <select
                  id="eventManager"
                  value={formData.eventManager}
                  onChange={(e) =>
                    setFormData({ ...formData, eventManager: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                >
                  <option value="">Select event manager</option>
                  {getAllUsers().map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-400">
                  Event sorumlusu (bu bilgi kullanıcı profilinde saklanacak)
                </p>
              </div>

              <div>
                <label
                  htmlFor="ticketManager"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Ticket Manager *
                </label>
                <select
                  id="ticketManager"
                  value={formData.ticketManager}
                  onChange={(e) =>
                    setFormData({ ...formData, ticketManager: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                >
                  <option value="">Select ticket manager</option>
                  {getAllUsers().map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-400">
                  Bilet sorumlusu (bu bilgi kullanıcı profilinde saklanacak)
                </p>
              </div>

            </div>
              </div>
            ) : (
              <div className="px-6 pb-4">
                <p className="text-sm text-slate-400">{getSectionSummary("ownership")}</p>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/events"
              className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-6 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              Cancel
            </Link>
            <div className="flex items-center gap-3">
              {showSuccess && (
                <span className="text-sm text-green-400">
                  {eventStatus === "draft" ? "Draft saved" : "Event published"}
                </span>
              )}
              <button
                type="button"
                onClick={handleSaveDraft}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-6 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={handlePublish}
                className="rounded-lg border border-blue-600 bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                Publish Event
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
