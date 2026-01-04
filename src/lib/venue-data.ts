/**
 * Venue data (capacity, curfew, etc.)
 * In production, this would come from a database
 */

export interface VenueData {
  name: string;
  city: string;
  maxCapacity: number;
  curfewTime: string; // HH:mm format
  defaultDoorOpen?: string; // HH:mm format
  defaultDoorClose?: string; // HH:mm format
}

export const VENUE_DATA: Record<string, VenueData> = {
  // Istanbul venues
  "Zorlu Center": {
    name: "Zorlu Center",
    city: "Istanbul",
    maxCapacity: 5000,
    curfewTime: "02:00",
    defaultDoorOpen: "20:00",
    defaultDoorClose: "02:00",
  },
  "Volkswagen Arena": {
    name: "Volkswagen Arena",
    city: "Istanbul",
    maxCapacity: 5000,
    curfewTime: "02:00",
    defaultDoorOpen: "19:00",
    defaultDoorClose: "02:00",
  },
  "KüçükÇiftlik Park": {
    name: "KüçükÇiftlik Park",
    city: "Istanbul",
    maxCapacity: 10000,
    curfewTime: "03:00",
    defaultDoorOpen: "18:00",
    defaultDoorClose: "03:00",
  },
  
  // Bodrum venues
  "Halikarnas": {
    name: "Halikarnas",
    city: "Bodrum",
    maxCapacity: 3000,
    curfewTime: "04:00",
    defaultDoorOpen: "22:00",
    defaultDoorClose: "04:00",
  },
  "White House": {
    name: "White House",
    city: "Bodrum",
    maxCapacity: 2000,
    curfewTime: "04:00",
    defaultDoorOpen: "22:00",
    defaultDoorClose: "04:00",
  },
  
  // Generic fallbacks
  "Central Park": {
    name: "Central Park",
    city: "New York",
    maxCapacity: 10000,
    curfewTime: "23:00",
    defaultDoorOpen: "18:00",
    defaultDoorClose: "23:00",
  },
  "Convention Center": {
    name: "Convention Center",
    city: "Istanbul",
    maxCapacity: 800,
    curfewTime: "23:00",
    defaultDoorOpen: "09:00",
    defaultDoorClose: "23:00",
  },
};

/**
 * Get venue data by name
 */
export function getVenueData(venueName: string): VenueData | null {
  if (!venueName) return null;
  return VENUE_DATA[venueName] || null;
}

/**
 * Get all venues for a city
 */
export function getVenuesForCity(city: string): VenueData[] {
  if (!city) return [];
  return Object.values(VENUE_DATA).filter(v => v.city === city);
}



