import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLatestHistory, getPartySnapshots, getSnapshotByRef } from '../services/portalApi';
import { makeRowKey } from '../utils/keys';
import type { LatestHistoryItem, SnapshotItem, SnapshotRef } from '../types/rate';
import { logError } from '../utils/logger';

interface SnapshotSummary {
  refKey: string;
  itemCount: number;
  averageFinalRate: number;
  minFinalRate: number;
  maxFinalRate: number;
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function summarizeSnapshot(refKey: string, items: SnapshotItem[]): SnapshotSummary {
  if (!items.length) {
    return {
      refKey,
      itemCount: 0,
      averageFinalRate: 0,
      minFinalRate: 0,
      maxFinalRate: 0
    };
  }

  const rates = items.map((item) => toNumber(item.finalRate, 0));
  const total = rates.reduce((sum, value) => sum + value, 0);

  return {
    refKey,
    itemCount: items.length,
    averageFinalRate: total / items.length,
    minFinalRate: Math.min(...rates),
    maxFinalRate: Math.max(...rates)
  };
}

export function usePartyHistory(selectedParty: string, selectedSnapshotRef: string) {
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [latestHistory, setLatestHistory] = useState<LatestHistoryItem[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotRef[]>([]);

  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [snapshotError, setSnapshotError] = useState('');
  const [snapshotItems, setSnapshotItems] = useState<SnapshotItem[]>([]);
  const [snapshotSummaryByRef, setSnapshotSummaryByRef] = useState<Record<string, SnapshotSummary>>({});

  const summaryAbortRef = useRef(false);

  const loadHistory = useCallback(async () => {
    if (!selectedParty.trim()) {
      setLatestHistory([]);
      setSnapshots([]);
      setHistoryError('');
      setLoadingHistory(false);
      setSnapshotSummaryByRef({});
      return;
    }

    setLoadingHistory(true);
    setHistoryError('');

    try {
      const [historyRows, snapshotRows] = await Promise.all([
        getLatestHistory(selectedParty),
        getPartySnapshots(selectedParty)
      ]);
      setLatestHistory(historyRows);
      setSnapshots(snapshotRows);
    } catch (err) {
      setLatestHistory([]);
      setSnapshots([]);
      setHistoryError((err as Error)?.message || 'Unable to load history.');
      logError('usePartyHistory.loadHistory', err, { selectedParty });
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedParty]);

  const loadSnapshot = useCallback(async () => {
    if (!selectedSnapshotRef.trim()) {
      setSnapshotItems([]);
      setSnapshotError('');
      setLoadingSnapshot(false);
      return;
    }

    setLoadingSnapshot(true);
    setSnapshotError('');

    try {
      const items = await getSnapshotByRef(selectedSnapshotRef);
      setSnapshotItems(items);
      setSnapshotSummaryByRef((prev) => ({
        ...prev,
        [selectedSnapshotRef]: summarizeSnapshot(selectedSnapshotRef, items)
      }));
    } catch (err) {
      setSnapshotItems([]);
      setSnapshotError((err as Error)?.message || 'Unable to load snapshot.');
      logError('usePartyHistory.loadSnapshot', err, { selectedSnapshotRef });
    } finally {
      setLoadingSnapshot(false);
    }
  }, [selectedSnapshotRef]);

  const loadSnapshotSummaries = useCallback(async () => {
    if (!snapshots.length) {
      return;
    }

    const missingRefs = snapshots
      .map((snapshot) => snapshot.refKey)
      .filter((refKey) => !snapshotSummaryByRef[refKey]);

    if (!missingRefs.length) {
      return;
    }

    summaryAbortRef.current = false;
    const next: Record<string, SnapshotSummary> = {};

    await Promise.allSettled(
      missingRefs.map(async (refKey) => {
        try {
          const items = await getSnapshotByRef(refKey);
          next[refKey] = summarizeSnapshot(refKey, items);
        } catch (error) {
          logError('usePartyHistory.loadSnapshotSummaries', error, { refKey });
        }
      })
    );

    if (summaryAbortRef.current) {
      return;
    }

    if (Object.keys(next).length) {
      setSnapshotSummaryByRef((prev) => ({ ...prev, ...next }));
    }
  }, [snapshots, snapshotSummaryByRef]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  useEffect(() => {
    loadSnapshotSummaries();
    return () => {
      summaryAbortRef.current = true;
    };
  }, [loadSnapshotSummaries]);

  const latestHistoryByRowKey = useMemo(() => {
    const map: Record<string, LatestHistoryItem> = {};
    latestHistory.forEach((item) => {
      map[makeRowKey(item.category, item.product)] = item;
    });
    return map;
  }, [latestHistory]);

  const snapshotByRowKey = useMemo(() => {
    const map: Record<string, SnapshotItem> = {};
    snapshotItems.forEach((item) => {
      map[item.rowKey] = item;
    });
    return map;
  }, [snapshotItems]);

  return {
    loadingHistory,
    historyError,
    latestHistory,
    latestHistoryByRowKey,
    snapshots,
    loadingSnapshot,
    snapshotError,
    snapshotItems,
    snapshotByRowKey,
    snapshotSummaryByRef,
    reloadHistory: loadHistory,
    reloadSnapshot: loadSnapshot
  };
}
