/**
 * Ticketing System - Release-Based Architecture
 * 
 * Separates ticketing structure (what is sold) from platform distribution (where it is sold)
 */

export type TicketCategoryType = "Normal" | "VIP" | "Backstage" | "Table" | "Combo" | "Guestlist";

export type ReleaseType = 
  | "Early Bird"
  | "First Release"
  | "Second Release"
  | "Third Release"
  | "Fourth Release"
  | "Final Release"
  | "Door Sales";

export type ReleaseTransitionLogic = "by-date" | "by-capacity" | "whichever-first";

export type TicketRelease = {
  id: string;
  releaseType: ReleaseType;
  enabled: boolean;
  price: number;
  capacity: number;
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
  transitionLogic: ReleaseTransitionLogic;
};

export type TicketCategory = {
  id: string;
  categoryType: TicketCategoryType;
  releases: TicketRelease[];
};

export type EventTicketing = {
  eventId: string;
  categories: TicketCategory[];
};

/**
 * Guestlist data model
 * Guestlist is managed per category and consumes capacity but is NOT part of sold tickets
 */
export type EventGuestlist = {
  eventId: string;
  guestlistCounts: {
    normal?: number;
    vip?: number;
    backstage?: number;
    goldenCircle?: number;
    doorSales?: number; // Note: Door Sales typically doesn't have guestlist, but included for completeness
  };
};

/**
 * Get guestlist data for an event
 */
export function getEventGuestlist(eventId: string): EventGuestlist | null {
  if (typeof window === "undefined") return null;
  if (!eventId || typeof eventId !== "string") return null;
  
  try {
    const stored = localStorage.getItem(`event_guestlist_${eventId}`);
    if (!stored) return null;
    return JSON.parse(stored) as EventGuestlist;
  } catch (error) {
    console.warn("Error reading guestlist from localStorage:", error);
    return null;
  }
}

/**
 * Save guestlist data for an event
 */
export function saveEventGuestlist(guestlist: EventGuestlist): void {
  if (typeof window === "undefined") return;
  if (!guestlist || !guestlist.eventId) {
    console.warn("Invalid guestlist data provided");
    return;
  }
  try {
    localStorage.setItem(`event_guestlist_${guestlist.eventId}`, JSON.stringify(guestlist));
  } catch (error) {
    console.warn("Error saving guestlist to localStorage:", error);
  }
}

/**
 * Initialize default guestlist for an event (all zeros)
 */
export function initializeEventGuestlist(eventId: string): EventGuestlist {
  const existing = getEventGuestlist(eventId);
  if (existing) return existing;
  
  const guestlist: EventGuestlist = {
    eventId,
    guestlistCounts: {},
  };
  
  saveEventGuestlist(guestlist);
  return guestlist;
}

/**
 * Get guestlist count for a specific category
 */
export function getCategoryGuestlist(
  guestlist: EventGuestlist | null,
  categoryType: TicketCategoryType | "Golden Circle" | "Door Sales",
  categoryId?: string
): number {
  if (!guestlist) return 0;
  
  // Handle special category IDs
  if (categoryId?.startsWith("category-golden-circle-")) {
    return guestlist.guestlistCounts.goldenCircle || 0;
  }
  if (categoryId?.startsWith("category-door-sales-")) {
    return guestlist.guestlistCounts.doorSales || 0;
  }
  
  // Handle standard category types
  switch (categoryType) {
    case "Normal":
      return guestlist.guestlistCounts.normal || 0;
    case "VIP":
      return guestlist.guestlistCounts.vip || 0;
    case "Backstage":
      return guestlist.guestlistCounts.backstage || 0;
    default:
      return 0;
  }
}

/**
 * Discounted ticket allocation data model
 * Discounted tickets consume capacity but are tracked separately for revenue calculations
 */
export type DiscountPricingRule = "percentage" | "fixed-price" | "fixed-amount-off";

export type EventDiscountedAllocation = {
  eventId: string;
  enabled: boolean;
  discountedAllocations: {
    normal?: {
      count: number;
      pricingRule: DiscountPricingRule;
      percentage?: number; // For percentage discount (0-100)
      fixedPrice?: number; // For fixed ticket price
      fixedAmountOff?: number; // For fixed amount off
      label?: string; // Optional: Promo/Staff/Partner/Sponsor
    };
    vip?: {
      count: number;
      pricingRule: DiscountPricingRule;
      percentage?: number;
      fixedPrice?: number;
      fixedAmountOff?: number;
      label?: string;
    };
    backstage?: {
      count: number;
      pricingRule: DiscountPricingRule;
      percentage?: number;
      fixedPrice?: number;
      fixedAmountOff?: number;
      label?: string;
    };
    goldenCircle?: {
      count: number;
      pricingRule: DiscountPricingRule;
      percentage?: number;
      fixedPrice?: number;
      fixedAmountOff?: number;
      label?: string;
    };
    doorSales?: {
      count: number;
      pricingRule: DiscountPricingRule;
      percentage?: number;
      fixedPrice?: number;
      fixedAmountOff?: number;
      label?: string;
    };
  };
};

/**
 * Get discounted allocation data for an event
 */
export function getEventDiscountedAllocation(eventId: string): EventDiscountedAllocation | null {
  if (typeof window === "undefined") return null;
  if (!eventId || typeof eventId !== "string") return null;
  
  try {
    const stored = localStorage.getItem(`event_discounted_allocation_${eventId}`);
    if (!stored) return null;
    return JSON.parse(stored) as EventDiscountedAllocation;
  } catch (error) {
    console.warn("Error reading discounted allocation from localStorage:", error);
    return null;
  }
}

/**
 * Save discounted allocation data for an event
 */
export function saveEventDiscountedAllocation(allocation: EventDiscountedAllocation): void {
  if (typeof window === "undefined") return;
  if (!allocation || !allocation.eventId) {
    console.warn("Invalid discounted allocation data provided");
    return;
  }
  try {
    localStorage.setItem(`event_discounted_allocation_${allocation.eventId}`, JSON.stringify(allocation));
  } catch (error) {
    console.warn("Error saving discounted allocation to localStorage:", error);
  }
}

/**
 * Initialize default discounted allocation for an event
 */
export function initializeEventDiscountedAllocation(eventId: string): EventDiscountedAllocation {
  const existing = getEventDiscountedAllocation(eventId);
  if (existing) return existing;
  
  const allocation: EventDiscountedAllocation = {
    eventId,
    enabled: false,
    discountedAllocations: {},
  };
  
  saveEventDiscountedAllocation(allocation);
  return allocation;
}

/**
 * Get discounted count for a specific category
 */
export function getCategoryDiscountedCount(
  allocation: EventDiscountedAllocation | null,
  categoryType: TicketCategoryType | "Golden Circle" | "Door Sales",
  categoryId?: string
): number {
  if (!allocation || !allocation.enabled) return 0;
  
  // Handle special category IDs
  if (categoryId?.startsWith("category-golden-circle-")) {
    return allocation.discountedAllocations.goldenCircle?.count || 0;
  }
  if (categoryId?.startsWith("category-door-sales-")) {
    return allocation.discountedAllocations.doorSales?.count || 0;
  }
  
  // Handle standard category types
  switch (categoryType) {
    case "Normal":
      return allocation.discountedAllocations.normal?.count || 0;
    case "VIP":
      return allocation.discountedAllocations.vip?.count || 0;
    case "Backstage":
      return allocation.discountedAllocations.backstage?.count || 0;
    default:
      return 0;
  }
}

/**
 * Calculate sellable capacity for a category
 * sellable = categoryCapacity - guestlist - discountedCount
 */
export function getSellableCapacity(
  categoryCapacity: number,
  guestlistCount: number,
  discountedCount: number = 0
): number {
  return Math.max(0, categoryCapacity - guestlistCount - discountedCount);
}

/**
 * Default release order (cannot be reordered)
 */
export const RELEASE_ORDER: ReleaseType[] = [
  "Early Bird",
  "First Release",
  "Second Release",
  "Third Release",
  "Fourth Release",
  "Final Release",
  "Door Sales",
];

/**
 * Default ticket categories
 */
export const DEFAULT_CATEGORIES: TicketCategoryType[] = [
  "Normal",
  "VIP",
  "Backstage",
];

/**
 * Create default releases for a category
 */
export function createDefaultReleases(): TicketRelease[] {
  return RELEASE_ORDER.map((releaseType, index) => ({
    id: `release-${Date.now()}-${index}`,
    releaseType,
    enabled: releaseType === "Early Bird" || releaseType === "First Release", // Enable first two by default
    price: 0,
    capacity: 0,
    transitionLogic: "whichever-first",
  }));
}

/**
 * Create a new ticket category
 */
export function createTicketCategory(categoryType: TicketCategoryType): TicketCategory {
  return {
    id: `category-${Date.now()}`,
    categoryType,
    releases: createDefaultReleases(),
  };
}

/**
 * Get ticketing data for an event
 */
export function getEventTicketing(eventId: string): EventTicketing | null {
  if (typeof window === "undefined") return null;
  if (!eventId || typeof eventId !== "string") return null;
  
  try {
    const stored = localStorage.getItem(`event_ticketing_${eventId}`);
    if (!stored) return null;
    return JSON.parse(stored) as EventTicketing;
  } catch (error) {
    console.warn("Error reading ticketing from localStorage:", error);
    return null;
  }
}

/**
 * Save ticketing data for an event
 */
export function saveEventTicketing(ticketing: EventTicketing): void {
  if (typeof window === "undefined") return;
  if (!ticketing || !ticketing.eventId) {
    console.warn("Invalid ticketing data provided");
    return;
  }
  try {
    localStorage.setItem(`event_ticketing_${ticketing.eventId}`, JSON.stringify(ticketing));
  } catch (error) {
    console.warn("Error saving ticketing to localStorage:", error);
  }
}

/**
 * Initialize default ticketing for an event
 */
export function initializeEventTicketing(eventId: string): EventTicketing {
  const existing = getEventTicketing(eventId);
  if (existing) return existing;
  
  const ticketing: EventTicketing = {
    eventId,
    categories: DEFAULT_CATEGORIES.map(createTicketCategory),
  };
  
  saveEventTicketing(ticketing);
  return ticketing;
}










