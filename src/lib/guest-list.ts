/**
 * Guest List System - Standalone Management
 * 
 * Manages guest list allocations per event and category.
 * Guest list tickets consume capacity but are NOT part of sold tickets.
 */

export type GuestListCategory = "normal" | "vip" | "backstage" | "goldenCircle" | "doorSales";

export type GuestListAllocationMode = "all-to-normal" | "split-evenly" | "custom";

export type GuestListAllocations = {
  normal: number;
  vip?: number;
  backstage?: number;
  goldenCircle?: number;
  doorSales?: number;
};

/**
 * Guest List data model for an event
 */
export type EventGuestList = {
  eventId: string;
  enabled: boolean;
  total: number;
  allocationMode: GuestListAllocationMode;
  allocations: GuestListAllocations;
  lastUpdated?: string; // ISO date string
};

/**
 * Get guest list data for an event
 */
export function getEventGuestList(eventId: string): EventGuestList | null {
  if (typeof window === "undefined") return null;
  if (!eventId || typeof eventId !== "string") return null;
  
  try {
    const stored = localStorage.getItem(`event_guestlist_${eventId}`);
    if (!stored) return null;
    return JSON.parse(stored) as EventGuestList;
  } catch (error) {
    console.warn("Error reading guest list from localStorage:", error);
    return null;
  }
}

/**
 * Save guest list data for an event
 */
export function saveEventGuestList(guestList: EventGuestList): void {
  if (typeof window === "undefined") return;
  if (!guestList || !guestList.eventId) {
    console.warn("Invalid guest list data provided");
    return;
  }
  try {
    const updated = {
      ...guestList,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(`event_guestlist_${guestList.eventId}`, JSON.stringify(updated));
  } catch (error) {
    console.warn("Error saving guest list to localStorage:", error);
  }
}

/**
 * Initialize default guest list for an event
 */
export function initializeEventGuestList(eventId: string): EventGuestList {
  const existing = getEventGuestList(eventId);
  if (existing) return existing;
  
  const guestList: EventGuestList = {
    eventId,
    enabled: false,
    total: 0,
    allocationMode: "all-to-normal",
    allocations: {
      normal: 0,
    },
  };
  
  saveEventGuestList(guestList);
  return guestList;
}

/**
 * Get guest list count for a specific category
 */
export function getCategoryGuestListCount(
  guestList: EventGuestList | null,
  category: GuestListCategory
): number {
  if (!guestList || !guestList.enabled) return 0;
  
  switch (category) {
    case "normal":
      return guestList.allocations.normal || 0;
    case "vip":
      return guestList.allocations.vip || 0;
    case "backstage":
      return guestList.allocations.backstage || 0;
    case "goldenCircle":
      return guestList.allocations.goldenCircle || 0;
    case "doorSales":
      return guestList.allocations.doorSales || 0;
    default:
      return 0;
  }
}

/**
 * Calculate allocations based on mode
 */
export function calculateAllocations(
  total: number,
  mode: GuestListAllocationMode,
  enabledCategories: GuestListCategory[],
  customAllocations?: GuestListAllocations
): GuestListAllocations {
  if (mode === "all-to-normal") {
    return {
      normal: total,
      vip: 0,
      backstage: 0,
      goldenCircle: 0,
      doorSales: 0,
    };
  }
  
  if (mode === "split-evenly") {
    const perCategory = enabledCategories.length > 0 
      ? Math.floor(total / enabledCategories.length) 
      : 0;
    const remainder = total - (perCategory * enabledCategories.length);
    
    const result: GuestListAllocations = {
      normal: perCategory,
      vip: 0,
      backstage: 0,
      goldenCircle: 0,
      doorSales: 0,
    };
    
    // Distribute remainder starting with normal, then others
    let remaining = remainder;
    result.normal += remaining > 0 ? 1 : 0;
    remaining = Math.max(0, remaining - 1);
    
    if (enabledCategories.includes("vip")) {
      result.vip = perCategory + (remaining > 0 ? 1 : 0);
      remaining = Math.max(0, remaining - 1);
    }
    if (enabledCategories.includes("backstage")) {
      result.backstage = perCategory + (remaining > 0 ? 1 : 0);
      remaining = Math.max(0, remaining - 1);
    }
    if (enabledCategories.includes("goldenCircle")) {
      result.goldenCircle = perCategory + (remaining > 0 ? 1 : 0);
      remaining = Math.max(0, remaining - 1);
    }
    if (enabledCategories.includes("doorSales")) {
      result.doorSales = perCategory + (remaining > 0 ? 1 : 0);
    }
    
    return result;
  }
  
  // Custom mode
  return customAllocations || {
    normal: 0,
    vip: 0,
    backstage: 0,
    goldenCircle: 0,
    doorSales: 0,
  };
}

/**
 * Validate guest list allocations
 */
export function validateGuestList(
  guestList: EventGuestList,
  enabledCategories: GuestListCategory[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (guestList.enabled && guestList.total < 0) {
    errors.push("Guest list total cannot be negative");
  }
  
  if (guestList.enabled) {
    const allocations = calculateAllocations(
      guestList.total,
      guestList.allocationMode,
      enabledCategories,
      guestList.allocationMode === "custom" ? guestList.allocations : undefined
    );
    
    const allocatedTotal = 
      (allocations.normal || 0) +
      (allocations.vip || 0) +
      (allocations.backstage || 0) +
      (allocations.goldenCircle || 0) +
      (allocations.doorSales || 0);
    
    if (allocatedTotal > guestList.total) {
      errors.push(`Allocated total (${allocatedTotal}) exceeds guest list total (${guestList.total})`);
    }
    
    // Check for negative allocations
    Object.entries(allocations).forEach(([key, value]) => {
      if (value !== undefined && value < 0) {
        errors.push(`${key} allocation cannot be negative`);
      }
    });
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get total allocated count
 */
export function getTotalAllocated(allocations: GuestListAllocations): number {
  return (
    (allocations.normal || 0) +
    (allocations.vip || 0) +
    (allocations.backstage || 0) +
    (allocations.goldenCircle || 0) +
    (allocations.doorSales || 0)
  );
}






