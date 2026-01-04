/**
 * City to Timezone mapping
 */

export const CITY_TIMEZONE_MAP: Record<string, string> = {
  // Turkey
  "Istanbul": "Europe/Istanbul",
  "Ankara": "Europe/Istanbul",
  "Izmir": "Europe/Istanbul",
  "Bodrum": "Europe/Istanbul",
  "Antalya": "Europe/Istanbul",
  "Bursa": "Europe/Istanbul",
  "Gaziantep": "Europe/Istanbul",
  "Konya": "Europe/Istanbul",
  "Adana": "Europe/Istanbul",
  "Trabzon": "Europe/Istanbul",
  
  // Europe
  "London": "Europe/London",
  "Paris": "Europe/Paris",
  "Berlin": "Europe/Berlin",
  "Madrid": "Europe/Madrid",
  "Rome": "Europe/Rome",
  "Amsterdam": "Europe/Amsterdam",
  "Vienna": "Europe/Vienna",
  "Prague": "Europe/Prague",
  "Lisbon": "Europe/Lisbon",
  "Athens": "Europe/Athens",
  "Warsaw": "Europe/Warsaw",
  "Stockholm": "Europe/Stockholm",
  "Copenhagen": "Europe/Copenhagen",
  "Oslo": "Europe/Oslo",
  "Helsinki": "Europe/Helsinki",
  "Dublin": "Europe/Dublin",
  "Brussels": "Europe/Brussels",
  "Zurich": "Europe/Zurich",
  "Budapest": "Europe/Budapest",
  "Bucharest": "Europe/Bucharest",
  
  // Americas
  "New York": "America/New_York",
  "Los Angeles": "America/Los_Angeles",
  "Chicago": "America/Chicago",
  "Toronto": "America/Toronto",
  "Vancouver": "America/Vancouver",
  "Mexico City": "America/Mexico_City",
  "São Paulo": "America/Sao_Paulo",
  "Buenos Aires": "America/Buenos_Aires",
  "Lima": "America/Lima",
  "Bogotá": "America/Bogota",
  
  // Asia
  "Tokyo": "Asia/Tokyo",
  "Shanghai": "Asia/Shanghai",
  "Hong Kong": "Asia/Hong_Kong",
  "Singapore": "Asia/Singapore",
  "Bangkok": "Asia/Bangkok",
  "Dubai": "Asia/Dubai",
  "Mumbai": "Asia/Kolkata",
  "Seoul": "Asia/Seoul",
  "Jakarta": "Asia/Jakarta",
  "Manila": "Asia/Manila",
  
  // Middle East
  "Tel Aviv": "Asia/Jerusalem",
  "Riyadh": "Asia/Riyadh",
  "Cairo": "Africa/Cairo",
  "Beirut": "Asia/Beirut",
};

/**
 * Get timezone for a city
 */
export function getTimezoneForCity(city: string): string | null {
  if (!city) return null;
  return CITY_TIMEZONE_MAP[city] || null;
}



