"use client";

import { useState, useEffect } from "react";
import { loadDraftFromLocal, type EventDraft } from "@/lib/autosave";

interface UseRestoreDraftOptions {
  onRestore: (draft: EventDraft) => void;
  onDiscard: () => void;
}

export function useRestoreDraft({ onRestore, onDiscard }: UseRestoreDraftOptions) {
  const [showRestorePrompt, setShowRestorePrompt] = useState(false);
  const [draft, setDraft] = useState<EventDraft | null>(null);

  useEffect(() => {
    // Check for draft on mount
    const storedDraft = loadDraftFromLocal();
    if (storedDraft) {
      setDraft(storedDraft);
      setShowRestorePrompt(true);
    }
  }, []);

  const handleRestore = () => {
    if (draft) {
      onRestore(draft);
      setShowRestorePrompt(false);
      setDraft(null);
    }
  };

  const handleDiscard = () => {
    onDiscard();
    setShowRestorePrompt(false);
    setDraft(null);
  };

  return {
    showRestorePrompt,
    draft,
    handleRestore,
    handleDiscard,
  };
}



