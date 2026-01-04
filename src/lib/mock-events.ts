export type PlatformEvent = {
  id: string;
  name: string;
  date: string; // ISO date string
  city: string;
  venue: string;
  platformId: string; // matches platform.id
  ticketsSold: number;
  grossRevenue: number;
};

// Mock events across multiple platforms and years
export const mockEvents: PlatformEvent[] = [
  // Eventix events - 2024
  {
    id: "evt-1",
    name: "Summer Music Festival",
    date: "2024-07-15",
    city: "New York",
    venue: "Central Park",
    platformId: "eventix",
    ticketsSold: 3000,
    grossRevenue: 210000,
  },
  {
    id: "evt-2",
    name: "Tech Conference 2024",
    date: "2024-06-20",
    city: "Istanbul",
    venue: "Convention Center",
    platformId: "eventix",
    ticketsSold: 750,
    grossRevenue: 60000,
  },
  {
    id: "evt-3",
    name: "Food & Wine Festival",
    date: "2024-09-12",
    city: "Istanbul",
    venue: "Waterfront Plaza",
    platformId: "eventix",
    ticketsSold: 1100,
    grossRevenue: 77000,
  },
  {
    id: "evt-4",
    name: "Beach Party",
    date: "2024-08-05",
    city: "Bodrum",
    venue: "Sunset Beach",
    platformId: "eventix",
    ticketsSold: 800,
    grossRevenue: 56000,
  },
  // Eventix events - 2023
  {
    id: "evt-5",
    name: "Winter Music Festival",
    date: "2023-12-10",
    city: "New York",
    venue: "Central Park",
    platformId: "eventix",
    ticketsSold: 2500,
    grossRevenue: 175000,
  },
  {
    id: "evt-6",
    name: "Spring Concert",
    date: "2023-04-20",
    city: "Istanbul",
    venue: "Convention Center",
    platformId: "eventix",
    ticketsSold: 600,
    grossRevenue: 48000,
  },
  // Xceed events - 2024
  {
    id: "evt-7",
    name: "Summer Music Festival",
    date: "2024-07-15",
    city: "New York",
    venue: "Central Park",
    platformId: "xceed",
    ticketsSold: 1200,
    grossRevenue: 84000,
  },
  {
    id: "evt-8",
    name: "Jazz Night",
    date: "2024-05-10",
    city: "Lisbon",
    venue: "Blue Note",
    platformId: "xceed",
    ticketsSold: 300,
    grossRevenue: 21000,
  },
  {
    id: "evt-9",
    name: "Electronic Music Night",
    date: "2024-10-22",
    city: "Istanbul",
    venue: "Waterfront Plaza",
    platformId: "xceed",
    ticketsSold: 950,
    grossRevenue: 66500,
  },
  // Xceed events - 2023
  {
    id: "evt-10",
    name: "Holiday Party",
    date: "2023-12-31",
    city: "Lisbon",
    venue: "Blue Note",
    platformId: "xceed",
    ticketsSold: 400,
    grossRevenue: 28000,
  },
  // Resident Advisor events - 2024
  {
    id: "evt-11",
    name: "Art Exhibition Opening",
    date: "2024-04-15",
    city: "London",
    venue: "Modern Art Museum",
    platformId: "resident-advisor",
    ticketsSold: 480,
    grossRevenue: 33600,
  },
  {
    id: "evt-12",
    name: "Gallery Night",
    date: "2024-08-20",
    city: "London",
    venue: "Modern Art Museum",
    platformId: "resident-advisor",
    ticketsSold: 320,
    grossRevenue: 22400,
  },
  // Resident Advisor events - 2023
  {
    id: "evt-13",
    name: "Summer Art Show",
    date: "2023-07-05",
    city: "London",
    venue: "Modern Art Museum",
    platformId: "resident-advisor",
    ticketsSold: 550,
    grossRevenue: 38500,
  },
  // 2025 events (future)
  {
    id: "evt-14",
    name: "New Year Festival",
    date: "2025-01-15",
    city: "New York",
    venue: "Central Park",
    platformId: "eventix",
    ticketsSold: 2800,
    grossRevenue: 196000,
  },
  {
    id: "evt-15",
    name: "Spring Music Festival",
    date: "2025-03-20",
    city: "Istanbul",
    venue: "Convention Center",
    platformId: "xceed",
    ticketsSold: 1100,
    grossRevenue: 77000,
  },
];

// Mock tax rate (20% of gross revenue)
export const TAX_RATE = 0.20;

export function getEventsByPlatformAndYear(
  platformId: string,
  year: number
): PlatformEvent[] {
  return mockEvents.filter((event) => {
    const eventYear = new Date(event.date).getFullYear();
    return event.platformId === platformId && eventYear === year;
  });
}










