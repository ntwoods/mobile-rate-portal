import { memo } from 'react';
import { DetailRow } from './DetailRow';
import styles from './RateCard.module.css';
import { formatCurrencyInr, formatDateTime } from '../utils/format';
import type { RateViewRow } from '../types/rate';

interface RateCardProps {
  row: RateViewRow;
  onEdit: () => void;
  onToggleOwner: (value: boolean) => void;
  onToggleFinal: (value: boolean) => void;
}

export const RateCard = memo(function RateCard({ row, onEdit, onToggleOwner, onToggleFinal }: RateCardProps) {
  return (
    <article className={styles.root}>
      <div className={styles.head}>
        <div className={styles.headLeft}>
          <p className={styles.category}>{row.category}</p>
          <h3 className={styles.product}>{row.product}</h3>
          <p className={styles.terms}>{row.paymentTerms} Days Payment Terms</p>
        </div>

        <div className={styles.headRight}>
          {row.locked ? <span className={styles.lockedBadge}>Locked</span> : <span className={styles.unlockedBadge}>Unlocked</span>}
          <button type="button" className={styles.edit} onClick={onEdit}>Quick Edit</button>
        </div>
      </div>

      <div className={styles.hero}>
        <p className={styles.heroLabel}>Current Final Rate</p>
        <p className={styles.heroValue}>
          {row.calc.finalRate === null ? 'N/A' : formatCurrencyInr(row.calc.finalRate)}
        </p>
        {row.locked && row.lockTimestamp ? (
          <p className={styles.heroMeta}>Locked on {formatDateTime(row.lockTimestamp)}</p>
        ) : null}
      </div>

      <div className={styles.meta}>
        <DetailRow label="List Price" value={row.sourceListPrice === null ? 'N/A' : formatCurrencyInr(row.sourceListPrice)} />
        <DetailRow label="TD 20% Base" value={formatCurrencyInr(row.calc.tdRate)} />
        <DetailRow label="After Special Disc" value={formatCurrencyInr(row.calc.afterSpecialDiscRate)} />
      </div>

      <div className={styles.controls}>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={row.draft.ownerChecked}
            onChange={(event) => onToggleOwner(event.target.checked)}
          />
          Save Snapshot
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={row.draft.finalActionChecked}
            onChange={(event) => onToggleFinal(event.target.checked)}
          />
          Party Agreed
        </label>
      </div>
    </article>
  );
});
