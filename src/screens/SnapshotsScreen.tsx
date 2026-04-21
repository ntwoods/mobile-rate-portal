import { useMemo, useState } from 'react';
import { EmptyState, SearchInput, SegmentedControl, SkeletonList } from '../components';
import type { SnapshotRef } from '../types/rate';
import { formatCurrencyInr, formatDateTime } from '../utils/format';
import styles from './Screen.module.css';

interface SnapshotSummary {
  refKey: string;
  itemCount: number;
  averageFinalRate: number;
  minFinalRate: number;
  maxFinalRate: number;
}

interface SnapshotsScreenProps {
  selectedParty: string;
  snapshots: SnapshotRef[];
  selectedSnapshotRef: string;
  summaryByRef: Record<string, SnapshotSummary>;
  onSelectSnapshot: (refKey: string) => void;
  loading: boolean;
  error: string;
  onRetry: () => void;
}

function normalizeActionTag(value: string): string {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
}

export function SnapshotsScreen(props: SnapshotsScreenProps) {
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<'ALL' | 'OWNER_APPROVED' | 'PARTY_AGREED' | 'DISPATCHED'>('ALL');

  const filtered = useMemo(() => {
    return props.snapshots.filter((snapshot) => {
      const action = normalizeActionTag(snapshot.actionTag);
      if (actionFilter !== 'ALL' && action !== actionFilter) {
        return false;
      }

      const searchText = query.trim().toLowerCase();
      if (!searchText) {
        return true;
      }

      const hay = [
        snapshot.refKey,
        snapshot.userEmail,
        snapshot.actionTag,
        snapshot.snapshotDateTime
      ]
        .join(' ')
        .toLowerCase();

      return hay.includes(searchText);
    });
  }, [props.snapshots, query, actionFilter]);

  if (props.loading) {
    return <SkeletonList count={3} />;
  }

  if (!props.snapshots.length) {
    return <EmptyState title="No Saved Discussions" message="Saved owner/final actions will appear here." />;
  }

  return (
    <section className={styles.root}>
      <div className={styles.card}>
        <h2 className={styles.title}>Snapshots / Saved Discussions</h2>
        <p className={styles.muted}>Party context: {props.selectedParty || '-'}</p>

        <SearchInput value={query} onChange={setQuery} placeholder="Search snapshot ref, user, action" />

        <SegmentedControl<'ALL' | 'OWNER_APPROVED' | 'PARTY_AGREED' | 'DISPATCHED'>
          value={actionFilter}
          onChange={setActionFilter}
          items={[
            { value: 'ALL', label: 'All' },
            { value: 'OWNER_APPROVED', label: 'Owner' },
            { value: 'PARTY_AGREED', label: 'Agreed' },
            { value: 'DISPATCHED', label: 'Dispatch' }
          ]}
        />

        {props.error ? (
          <div className={styles.inlineErrorCard}>
            <p>{props.error}</p>
            <button type="button" className={styles.secondary} onClick={props.onRetry}>Retry</button>
          </div>
        ) : null}

        {!filtered.length ? (
          <EmptyState title="No Matching Snapshot" message="Try a different search/filter combination." />
        ) : (
          <div className={styles.stack}>
            {filtered.map((snapshot) => {
              const summary = props.summaryByRef[snapshot.refKey];
              return (
                <button
                  key={snapshot.refKey}
                  type="button"
                  className={`${styles.compactCard} ${props.selectedSnapshotRef === snapshot.refKey ? styles.activeCompactCard : ''}`}
                  onClick={() => props.onSelectSnapshot(snapshot.refKey)}
                >
                  <div className={styles.snapshotCardHead}>
                    <p className={styles.kicker}>{snapshot.actionTag || 'UNKNOWN'}</p>
                    <p className={styles.snapshotCount}>{snapshot.itemCount} items</p>
                  </div>
                  <h3 className={styles.title}>{formatDateTime(snapshot.snapshotDateTime)}</h3>
                  <p className={styles.muted}>By: {snapshot.userEmail || 'Unknown user'}</p>
                  {summary ? (
                    <div className={styles.summaryGrid}>
                      <p>Avg: {formatCurrencyInr(summary.averageFinalRate)}</p>
                      <p>Min: {formatCurrencyInr(summary.minFinalRate)}</p>
                      <p>Max: {formatCurrencyInr(summary.maxFinalRate)}</p>
                    </div>
                  ) : (
                    <p className={styles.muted}>Rate summary loading...</p>
                  )}
                  {props.selectedSnapshotRef === snapshot.refKey ? <p className={styles.muted}>Applied on rates screen</p> : null}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
