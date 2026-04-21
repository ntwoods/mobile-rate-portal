import { EmptyState } from '../components';
import type { RateViewRow } from '../types/rate';
import { formatCurrencyInr, formatDateTime } from '../utils/format';
import styles from './Screen.module.css';

interface LockResult {
  refKey: string;
  timestamp: string;
  userEmail: string;
}

interface ReviewLockScreenProps {
  selectedParty: string;
  rows: RateViewRow[];
  saving: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onOpenLockSheet: () => void;
  lastLockResult: LockResult | null;
}

export function ReviewLockScreen({
  selectedParty,
  rows,
  saving,
  note,
  onNoteChange,
  onOpenLockSheet,
  lastLockResult
}: ReviewLockScreenProps) {
  if (!selectedParty) {
    return <EmptyState title="Party Needed" message="Select a party in Rates screen before review and lock." />;
  }

  if (rows.length === 0) {
    return <EmptyState title="No Party-Agreed Items" message="Mark one or more products as Party Agreed from the Rates screen." />;
  }

  const total = rows.reduce((sum, row) => sum + (row.calc.finalRate || 0), 0);

  return (
    <section className={styles.root}>
      <div className={styles.card}>
        <h2 className={styles.title}>Review + Lock</h2>
        <p className={styles.muted}>Party: {selectedParty}</p>

        <div className={styles.rateHeroBlock}>
          <p className={styles.kicker}>Final Rate Hero</p>
          <h3 className={styles.rateHeroValue}>{formatCurrencyInr(total)}</h3>
          <p className={styles.muted}>{rows.length} product(s) selected for party agreement</p>
        </div>

        <label className={styles.label}>
          Optional Note
          <textarea
            className={styles.textarea}
            placeholder="Optional discussion note for lock audit"
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            rows={3}
          />
        </label>

        <div className={styles.stack}>
          {rows.map((row) => (
            <div key={row.rowKey} className={styles.compactCard}>
              <h4>{row.product}</h4>
              <p>{row.category} | {formatCurrencyInr(row.calc.finalRate || 0)}</p>
              <p>GST {row.draft.gstMode} | CD {row.draft.cdMode} | Freight {row.draft.freightMode} | Other {row.draft.otherChargesMode}</p>
            </div>
          ))}
        </div>

        {lastLockResult ? (
          <div className={styles.successState}>
            <h4>Locked Successfully</h4>
            <p>Reference: {lastLockResult.refKey}</p>
            <p>Timestamp: {formatDateTime(lastLockResult.timestamp)}</p>
            <p>User: {lastLockResult.userEmail}</p>
          </div>
        ) : null}

        <button type="button" className={styles.primary} onClick={onOpenLockSheet} disabled={saving}>
          {saving ? 'Locking...' : 'Lock As Party Agreed'}
        </button>
      </div>
    </section>
  );
}
