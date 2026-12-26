/**
 * Holds the brew plan between the calculator/recipe screens and the timer.
 * A transient intent, not saved data: it goes to `sessionStorage` only so that
 * reloading the page does not lose the plan.
 */

import type { BrewDraft } from '@/types';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface BrewDraftContextValue {
  draft: BrewDraft | null;
  beginBrew: (draft: BrewDraft) => void;
  clearBrew: () => void;
}

const STORAGE_KEY = 'brewmate-draft';

function readDraft(): BrewDraft | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as BrewDraft) : null;
  } catch {
    return null;
  }
}

function writeDraft(draft: BrewDraft | null): void {
  try {
    if (draft) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the plan then lasts until the page is reloaded.
  }
}

const BrewDraftContext = createContext<BrewDraftContextValue | null>(null);

export function BrewDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<BrewDraft | null>(readDraft);

  const beginBrew = useCallback((next: BrewDraft) => {
    writeDraft(next);
    setDraft(next);
  }, []);
  const clearBrew = useCallback(() => {
    writeDraft(null);
    setDraft(null);
  }, []);

  const value = useMemo(
    () => ({ draft, beginBrew, clearBrew }),
    [draft, beginBrew, clearBrew]
  );

  return <BrewDraftContext.Provider value={value}>{children}</BrewDraftContext.Provider>;
}

export function useBrewDraft(): BrewDraftContextValue {
  const context = useContext(BrewDraftContext);
  if (!context) throw new Error('useBrewDraft must be used inside BrewDraftProvider');
  return context;
}
