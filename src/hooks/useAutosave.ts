"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  type SaveStatus,
  type EventDraft,
  saveDraftToLocal,
  loadDraftFromLocal,
  clearDraftFromLocal,
  isOnline,
  debounce,
  retryWithBackoff,
} from "@/lib/autosave";

interface UseAutosaveOptions {
  onSave: (draft: EventDraft) => Promise<void>;
  getDraft: () => EventDraft;
  debounceMs?: number;
  autoSaveEnabled?: boolean;
}

export function useAutosave({
  onSave,
  getDraft,
  debounceMs = 2500,
  autoSaveEnabled = true,
}: UseAutosaveOptions) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(!isOnline());

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedDraftRef = useRef<string | null>(null);

  // Track online/offline status and sync state
  const [isSyncing, setIsSyncing] = useState(false);

  // Save function with retry logic (defined first to avoid TDZ)
  const performSave = useCallback(async () => {
    if (!isOnline()) {
      // Save locally when offline
      const draft = getDraft();
      saveDraftToLocal(draft);
      setStatus("offline");
      setIsDirty(true);
      return;
    }

    setStatus("saving");
    setError(null);

    try {
      const draft = getDraft();
      const draftString = JSON.stringify(draft);
      
      // Skip if unchanged
      if (draftString === lastSavedDraftRef.current) {
        setStatus("saved");
        setIsDirty(false);
        return;
      }

      // Save to backend with retry
      await retryWithBackoff(async () => {
        await onSave(draft);
      });

      // Also save locally as backup
      saveDraftToLocal(draft);
      lastSavedDraftRef.current = draftString;

      setStatus("saved");
      setLastSaved(new Date());
      setIsDirty(false);
      setError(null);
    } catch (err) {
      console.error("Autosave failed:", err);
      setStatus("error");
      setError(err instanceof Error ? err.message : "Save failed");
      
      // Still save locally as backup
      const draft = getDraft();
      saveDraftToLocal(draft);
      setIsDirty(true);
    }
  }, [onSave, getDraft]);

  // Track online/offline status and sync state
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      // Try to sync when back online
      if (isDirty) {
        setIsSyncing(true);
        performSave().finally(() => {
          setIsSyncing(false);
        });
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
      setStatus("offline");
      setIsSyncing(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isDirty, performSave]);

  // Debounced autosave (memoized to prevent recreation)
  const debouncedSaveRef = useRef<(() => void) | null>(null);
  
  useEffect(() => {
    debouncedSaveRef.current = debounce(() => {
      if (autoSaveEnabled) {
        performSave();
      }
    }, debounceMs);
  }, [autoSaveEnabled, debounceMs, performSave]);

  const debouncedSave = useCallback(() => {
    if (debouncedSaveRef.current) {
      debouncedSaveRef.current();
    }
  }, []);

  // Trigger autosave when data changes
  const markDirty = useCallback(() => {
    setIsDirty(true);
    if (autoSaveEnabled) {
      debouncedSave();
    }
  }, [autoSaveEnabled, debouncedSave]);

  // Manual save
  const saveNow = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    await performSave();
  }, [performSave]);

  // Clear draft
  const clearDraft = useCallback(() => {
    clearDraftFromLocal();
    lastSavedDraftRef.current = null;
    setIsDirty(false);
    setStatus("idle");
    setLastSaved(null);
  }, []);

  return {
    status,
    lastSaved,
    isDirty,
    error,
    isOffline,
    isSyncing,
    markDirty,
    saveNow,
    clearDraft,
  };
}

