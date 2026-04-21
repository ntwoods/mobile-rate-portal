import { useCallback, useMemo, useState } from 'react';
import { logError } from '../utils/logger';

const RECENT_PARTIES_KEY = 'mobile.portal.recent.parties.v1';

function readRecentParties(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PARTIES_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => String(item || '').trim()).filter(Boolean).slice(0, 8);
  } catch (error) {
    logError('recent-parties', error, { phase: 'read' });
    return [];
  }
}

function writeRecentParties(items: string[]) {
  try {
    localStorage.setItem(RECENT_PARTIES_KEY, JSON.stringify(items.slice(0, 8)));
  } catch (error) {
    logError('recent-parties', error, { phase: 'write' });
  }
}

export function useRecentParties() {
  const [recentParties, setRecentParties] = useState<string[]>(() => readRecentParties());

  const pushRecentParty = useCallback((partyName: string) => {
    const normalized = String(partyName || '').trim();
    if (!normalized) {
      return;
    }

    setRecentParties((prev) => {
      const next = [normalized, ...prev.filter((item) => item.toLowerCase() !== normalized.toLowerCase())].slice(0, 8);
      writeRecentParties(next);
      return next;
    });
  }, []);

  const clearRecentParties = useCallback(() => {
    setRecentParties([]);
    writeRecentParties([]);
  }, []);

  return useMemo(() => ({
    recentParties,
    pushRecentParty,
    clearRecentParties
  }), [recentParties, pushRecentParty, clearRecentParties]);
}
