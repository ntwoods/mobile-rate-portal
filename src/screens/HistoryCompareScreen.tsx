import { useEffect, useMemo, useState } from 'react';
import { EmptyState, SegmentedControl } from '../components';
import type { LatestHistoryItem, RateViewRow, SnapshotItem, SnapshotRef } from '../types/rate';
import { formatCurrencyInr, formatDateTime } from '../utils/format';
import styles from './Screen.module.css';

interface HistoryCompareScreenProps {
  selectedSnapshotRef: string;
  snapshotRefs: SnapshotRef[];
  onSelectSnapshot: (refKey: string) => void;
  historyRows: LatestHistoryItem[];
  currentRows: RateViewRow[];
  snapshotItemsByRowKey: Record<string, SnapshotItem>;
  error?: string;
  onRetry?: () => void;
}

function compareClass(a: number | null | undefined, b: number | null | undefined): string {
  const left = Number(a ?? 0);
  const right = Number(b ?? 0);
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return styles.compareNeutral;
  }
  if (left > right) {
    return styles.compareHigher;
  }
  if (left < right) {
    return styles.compareLower;
  }
  return styles.compareNeutral;
}

export function HistoryCompareScreen(props: HistoryCompareScreenProps) {
  const [mode, setMode] = useState<'AUDIT' | 'COMPARE'>('AUDIT');
  const [selectedRowKey, setSelectedRowKey] = useState('');

  useEffect(() => {
    if (!selectedRowKey && props.currentRows.length > 0) {
      setSelectedRowKey(props.currentRows[0].rowKey);
    }
  }, [selectedRowKey, props.currentRows]);

  const selectedCurrentRow = props.currentRows.find((row) => row.rowKey === selectedRowKey) || null;
  const selectedSnapshotRow = selectedRowKey ? props.snapshotItemsByRowKey[selectedRowKey] || null : null;

  const timelineRows = useMemo(
    () => [...props.snapshotRefs].sort((a, b) => {
      const left = new Date(a.snapshotDateTime).getTime() || 0;
      const right = new Date(b.snapshotDateTime).getTime() || 0;
      return right - left;
    }),
    [props.snapshotRefs]
  );

  if (!props.historyRows.length && !props.snapshotRefs.length) {
    return <EmptyState title="No Audit Data" message="History and lock timeline will appear after saves and locks." />;
  }

  return (
    <section className={styles.root}>
      <div className={styles.card}>
        <h2 className={styles.title}>Locked / History / Audit</h2>
        <SegmentedControl<'AUDIT' | 'COMPARE'>
          value={mode}
          onChange={setMode}
          items={[
            { value: 'AUDIT', label: 'Audit' },
            { value: 'COMPARE', label: 'Compare' }
          ]}
        />

        {props.error ? (
          <div className={styles.inlineErrorCard}>
            <p>{props.error}</p>
            {props.onRetry ? (
              <button type="button" className={styles.secondary} onClick={props.onRetry}>Retry</button>
            ) : null}
          </div>
        ) : null}

        {mode === 'AUDIT' ? (
          <>
            <h3 className={styles.subtitle}>Recent Lock Timeline</h3>
            <div className={styles.stack}>
              {timelineRows.slice(0, 20).map((snapshot) => (
                <article key={snapshot.refKey} className={styles.compactCard}>
                  <p className={styles.kicker}>{snapshot.actionTag}</p>
                  <h4>{formatDateTime(snapshot.snapshotDateTime)}</h4>
                  <p className={styles.muted}>By: {snapshot.userEmail || 'Unknown user'}</p>
                  <p className={styles.muted}>Items: {snapshot.itemCount}</p>
                </article>
              ))}
            </div>

            <h3 className={styles.subtitle}>Latest Item History</h3>
            <div className={styles.stack}>
              {props.historyRows.slice(0, 30).map((item) => (
                <article key={item.rowKey} className={styles.compactCard}>
                  <p className={styles.kicker}>{item.category}</p>
                  <h4>{item.product}</h4>
                  <p className={styles.muted}>Final: {formatCurrencyInr(item.lastFinalRate)}</p>
                  <p className={styles.muted}>Action: {item.lastActionTag}</p>
                  <p className={styles.muted}>When: {formatDateTime(item.lastTimestamp)}</p>
                  <p className={styles.muted}>Who: {item.lastUserEmail || '-'}</p>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <h3 className={styles.subtitle}>Compare View</h3>
            <p className={styles.muted}>Latest List vs Saved Snapshot vs Current Working</p>

            {props.snapshotRefs.length > 0 ? (
              <div className={styles.chipGroup}>
                {props.snapshotRefs.slice(0, 6).map((snapshot) => (
                  <button
                    key={snapshot.refKey}
                    type="button"
                    className={`${styles.filterChipBtn} ${props.selectedSnapshotRef === snapshot.refKey ? styles.activeFilterChipBtn : ''}`}
                    onClick={() => props.onSelectSnapshot(snapshot.refKey)}
                  >
                    {snapshot.actionTag} - {formatDateTime(snapshot.snapshotDateTime)}
                  </button>
                ))}
              </div>
            ) : null}

            {props.currentRows.length > 0 ? (
              <label className={styles.label}>
                Product
                <select
                  className={styles.select}
                  value={selectedRowKey}
                  onChange={(event) => setSelectedRowKey(event.target.value)}
                >
                  {props.currentRows.map((row) => (
                    <option key={row.rowKey} value={row.rowKey}>
                      {row.product}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {!selectedCurrentRow ? (
              <EmptyState title="No Working Product" message="Select party and load products to compare values." />
            ) : (
              <div className={styles.compareStack}>
                <article className={styles.compareCard}>
                  <p className={styles.kicker}>Latest List</p>
                  <h4>{selectedCurrentRow.product}</h4>
                  <p>List Price: {formatCurrencyInr(selectedCurrentRow.latestListPrice)}</p>
                  <p>Payment Terms: {selectedCurrentRow.paymentTerms} Days</p>
                  <p>WEF: {selectedCurrentRow.latestWEF || '-'}</p>
                </article>

                <article className={styles.compareCard}>
                  <p className={styles.kicker}>Saved Snapshot</p>
                  {selectedSnapshotRow ? (
                    <>
                      <p className={compareClass(selectedSnapshotRow.latestListPrice, selectedCurrentRow.latestListPrice)}>
                        List Price: {formatCurrencyInr(selectedSnapshotRow.latestListPrice)}
                      </p>
                      <p className={compareClass(selectedSnapshotRow.finalRate, selectedCurrentRow.calc.finalRate)}>
                        Final Rate: {formatCurrencyInr(selectedSnapshotRow.finalRate)}
                      </p>
                      <p>GST: {selectedSnapshotRow.gstMode}</p>
                      <p>CD: {selectedSnapshotRow.cdMode}</p>
                      <p>Freight: {selectedSnapshotRow.freightMode}</p>
                    </>
                  ) : (
                    <p className={styles.muted}>No row found in selected snapshot for this product.</p>
                  )}
                </article>

                <article className={styles.compareCard}>
                  <p className={styles.kicker}>Current Working</p>
                  <p>List Basis: {selectedCurrentRow.sourceListPrice === null ? 'N/A' : formatCurrencyInr(selectedCurrentRow.sourceListPrice)}</p>
                  <p>After Disc: {formatCurrencyInr(selectedCurrentRow.calc.afterSpecialDiscRate)}</p>
                  <p className={styles.compareFocus}>Final Rate: {selectedCurrentRow.calc.finalRate === null ? 'N/A' : formatCurrencyInr(selectedCurrentRow.calc.finalRate)}</p>
                  <p>GST: {selectedCurrentRow.draft.gstMode}</p>
                  <p>CD: {selectedCurrentRow.draft.cdMode}</p>
                  <p>Freight: {selectedCurrentRow.draft.freightMode}</p>
                </article>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
