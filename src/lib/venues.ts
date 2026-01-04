export type Venue = {
  id: string;
  name: string;
  city: string;
};

const STORAGE_KEY = "venues_list";

// Initial venues list
const INITIAL_VENUES: Venue[] = [
  { id: "venue-1", name: "Central Park", city: "New York" },
  { id: "venue-2", name: "Convention Center", city: "Istanbul" },
  { id: "venue-3", name: "Blue Note", city: "Lisbon" },
  { id: "venue-4", name: "Sunset Beach", city: "Bodrum" },
  { id: "venue-5", name: "Modern Art Museum", city: "London" },
  { id: "venue-6", name: "Waterfront Plaza", city: "Istanbul" },
];

function initializeVenues(): Venue[] {
  if (typeof window === "undefined") return [];

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // Invalid data, reinitialize
    }
  }

  // Initialize with default venues
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_VENUES));
  return INITIAL_VENUES;
}

export function getAllVenues(): Venue[] {
  if (typeof window === "undefined") return [];
  return initializeVenues();
}

export function getVenueById(id: string): Venue | undefined {
  const venues = getAllVenues();
  return venues.find((v) => v.id === id);
}

export function getVenueByName(name: string): Venue | undefined {
  const venues = getAllVenues();
  return venues.find((v) => v.name === name);
}
