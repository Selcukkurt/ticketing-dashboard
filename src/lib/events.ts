export type EventStatus = "Upcoming" | "Completed" | "Archived";

export type Event = {
  id: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  venueId: string;
  city: string;
  status: EventStatus;
  capacity: number;
  ticketsSold: number;
  ticketsPercent: number;
  revenue?: number;
};

// Single source of truth for events data
export const mockEvents: Event[] = [
  {
    id: "1",
    name: "Summer Music Festival",
    date: "2024-07-15",
    time: "18:00",
    venue: "Central Park",
    venueId: "venue-1",
    city: "New York",
    status: "Upcoming",
    capacity: 5000,
    ticketsSold: 4200,
    ticketsPercent: 84,
    revenue: 320000,
  },
  {
    id: "2",
    name: "Tech Conference 2024",
    date: "2024-06-20",
    time: "09:00",
    venue: "Convention Center",
    venueId: "venue-2",
    city: "Istanbul",
    status: "Upcoming",
    capacity: 800,
    ticketsSold: 750,
    ticketsPercent: 94,
    revenue: 120000,
  },
  {
    id: "3",
    name: "Jazz Night",
    date: "2024-05-10",
    time: "20:00",
    venue: "Blue Note",
    venueId: "venue-3",
    city: "Lisbon",
    status: "Completed",
    capacity: 300,
    ticketsSold: 300,
    ticketsPercent: 100,
    revenue: 45000,
  },
  {
    id: "4",
    name: "Beach Party",
    date: "2024-08-05",
    time: "16:00",
    venue: "Sunset Beach",
    venueId: "venue-4",
    city: "Bodrum",
    status: "Upcoming",
    capacity: 2000,
    ticketsSold: 1200,
    ticketsPercent: 60,
    revenue: 180000,
  },
  {
    id: "5",
    name: "Art Exhibition Opening",
    date: "2024-04-15",
    time: "19:00",
    venue: "Modern Art Museum",
    venueId: "venue-5",
    city: "London",
    status: "Archived",
    capacity: 500,
    ticketsSold: 480,
    ticketsPercent: 96,
    revenue: 72000,
  },
  {
    id: "6",
    name: "Food & Wine Festival",
    date: "2024-09-12",
    time: "12:00",
    venue: "Waterfront Plaza",
    venueId: "venue-6",
    city: "Istanbul",
    status: "Upcoming",
    capacity: 1500,
    ticketsSold: 1100,
    ticketsPercent: 73,
    revenue: 165000,
  },
];

/**
 * Find an event by ID with normalized matching (trim + toLowerCase)
 * @param id - The event ID to search for
 * @returns The event if found, undefined otherwise
 */
export function findEventById(id: string | undefined | null): Event | undefined {
  if (!id) return undefined;
  
  const normalizedId = id.trim().toLowerCase();
  return mockEvents.find((event) => event.id.trim().toLowerCase() === normalizedId);
}

/**
 * Get all events
 * @returns Array of all events
 */
export function getAllEvents(): Event[] {
  return mockEvents;
}










