/**
 * Autosave and offline management utilities
 */

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "offline";

export interface AutosaveState {
  status: SaveStatus;
  lastSaved: Date | null;
  isDirty: boolean;
  error: string | null;
}

export interface EventDraft {
  eventId?: string;
  formData: any;
  totalEventCapacity: number;
  categoryCapacities: any;
  ticketingCategories: any[];
  timeTableRooms: any[];
  platformCapacities: any;
  guestListAllocations: any;
  guestListDistributions?: any[];
  eventCurrency: string;
  hasVIP: boolean;
  hasBackstage: boolean;
  hasGoldenCircle: boolean;
  hasGuestList: boolean;
  lastModified: string;
  version: number;
}

const DRAFT_STORAGE_KEY = "event_draft_autosave";
const DRAFT_VERSION = 1;

/**
 * Save draft to localStorage
 */
export function saveDraftToLocal(draft: EventDraft): void {
  if (typeof window === "undefined") return;
  try {
    const data = {
      ...draft,
      lastModified: new Date().toISOString(),
      version: DRAFT_VERSION,
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn("Failed to save draft to localStorage:", error);
  }
}

/**
 * Load draft from localStorage
 */
export function loadDraftFromLocal(): EventDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!stored) return null;
    const draft = JSON.parse(stored);
    // Validate version
    if (draft.version !== DRAFT_VERSION) {
      console.warn("Draft version mismatch, discarding old draft");
      return null;
    }
    return draft;
  } catch (error) {
    console.warn("Failed to load draft from localStorage:", error);
    return null;
  }
}

/**
 * Clear draft from localStorage
 */
export function clearDraftFromLocal(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch (error) {
    console.warn("Failed to clear draft from localStorage:", error);
  }
}

/**
 * Check if online
 */
export function isOnline(): boolean {
  if (typeof window === "undefined") return true;
  return navigator.onLine;
}

/**
 * Debounce function (returns a stable function reference)
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  const debounced = (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
  return debounced;
}

/**
 * Retry with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError || new Error("Retry failed");
}

