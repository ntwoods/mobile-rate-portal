import { SegmentedControl } from '../components';
import type { CdMode, FreightMode, GstMode, OtherChargesMode, RateViewRow } from '../types/rate';
import { formatCurrencyInr } from '../utils/format';
import { normalizeDraft } from '../utils/calc';
import styles from './Screen.module.css';

interface ProductRateEditorScreenProps {
  row: RateViewRow | null;
  onBackHome: () => void;
  onOpenSheet: (type: 'gst' | 'freight' | 'cd') => void;
  onSpecialDiscChange: (value: string) => void;
  onCdPercentChange: (value: string) => void;
  onGstQuickChange: (value: GstMode) => void;
  onFreightQuickChange: (value: FreightMode) => void;
  onCdQuickChange: (value: CdMode) => void;
  onOtherChargesModeChange: (value: OtherChargesMode) => void;
  onResetRow: () => void;
  defaultNetCd: number;
}

export function ProductRateEditorScreen(props: ProductRateEditorScreenProps) {
  if (!props.row) {
    return (
      <section className={styles.root}>
        <div className={styles.card}>
          <h2 className={styles.title}>Product Rate Editor</h2>
          <p className={styles.muted}>Select a rate card from Rates tab to begin editing conditions.</p>
        </div>
      </section>
    );
  }

  const row = props.row;
  const normalized = normalizeDraft(row.draft, {
    DEFAULT_NET_CD_PERCENT: props.defaultNetCd
  });

  return (
    <section className={styles.root}>
      <div className={styles.card}>
        <div className={styles.editorHeader}>
          <div>
            <h2 className={styles.title}>{row.product}</h2>
            <p className={styles.muted}>{row.category} | {row.paymentTerms} Days</p>
          </div>
          <button type="button" className={styles.ghost} onClick={props.onResetRow}>Reset</button>
        </div>

        <label className={styles.label}>
          Special Discount %
          <div className={styles.numericInputRow}>
            <button
              type="button"
              className={styles.stepper}
              onClick={() => {
                const next = Math.max(0, Number(row.draft.specialDiscPctInput || 0) - 0.25);
                props.onSpecialDiscChange(String(next));
              }}
            >
              -0.25
            </button>
            <input
              className={styles.input}
              inputMode="decimal"
              value={row.draft.specialDiscPctInput}
              onChange={(event) => props.onSpecialDiscChange(event.target.value)}
            />
            <button
              type="button"
              className={styles.stepper}
              onClick={() => {
                const next = Math.max(0, Number(row.draft.specialDiscPctInput || 0) + 0.25);
                props.onSpecialDiscChange(String(next));
              }}
            >
              +0.25
            </button>
          </div>
          {normalized.specialDiscInvalid ? <small className={styles.helperError}>Enter a valid discount (0 or more).</small> : null}
        </label>

        <div className={styles.split}>
          <button type="button" className={styles.secondary} onClick={() => props.onOpenSheet('gst')}>
            GST: {row.draft.gstMode}
          </button>
          <button type="button" className={styles.secondary} onClick={() => props.onOpenSheet('freight')}>
            Freight: {row.draft.freightMode}
          </button>
        </div>

        <button type="button" className={styles.secondary} onClick={() => props.onOpenSheet('cd')}>
          CD: {row.draft.cdMode}
        </button>

        {row.draft.cdMode === 'PERCENT' ? (
          <label className={styles.label}>
            CD Percent
            <input
              className={styles.input}
              inputMode="decimal"
              value={row.draft.cdPercentInput}
              onChange={(event) => props.onCdPercentChange(event.target.value)}
            />
            {normalized.cdPercentMissing || normalized.cdPercentInvalid || normalized.cdPercentTooHigh ? (
              <small className={styles.helperError}>CD % must be a number between 0 and 99.99.</small>
            ) : null}
          </label>
        ) : null}

        <SegmentedControl<GstMode>
          value={row.draft.gstMode}
          onChange={props.onGstQuickChange}
          items={[
            { value: 'EXTRA', label: 'GST Extra' },
            { value: 'PAID', label: 'GST Paid' }
          ]}
        />

        <SegmentedControl<FreightMode>
          value={row.draft.freightMode}
          onChange={props.onFreightQuickChange}
          items={[
            { value: 'FOR', label: 'FOR' },
            { value: 'EXTRA', label: 'Extra' },
            { value: 'HALF_HALF', label: 'Half/Half' }
          ]}
        />

        <SegmentedControl<CdMode>
          value={row.draft.cdMode}
          onChange={props.onCdQuickChange}
          items={[
            { value: 'NET_RATES', label: 'Net Rates' },
            { value: 'PERCENT', label: 'Percent' }
          ]}
        />

        <SegmentedControl<OtherChargesMode>
          value={row.draft.otherChargesMode}
          onChange={props.onOtherChargesModeChange}
          items={[
            { value: 'NONE', label: 'Other: None' },
            { value: 'EXTRA', label: 'Other: Extra' },
            { value: 'INCLUDED', label: 'Other: Included' }
          ]}
        />

        <div className={styles.livePanel}>
          <p className={styles.liveKicker}>Live Calculation</p>
          <h3 className={styles.liveRate}>{row.calc.finalRate === null ? 'N/A' : formatCurrencyInr(row.calc.finalRate)}</h3>
          <div className={styles.liveGrid}>
            <p>List: {row.sourceListPrice === null ? 'N/A' : formatCurrencyInr(row.sourceListPrice)}</p>
            <p>TD Rate: {formatCurrencyInr(row.calc.tdRate)}</p>
            <p>After Disc: {formatCurrencyInr(row.calc.afterSpecialDiscRate)}</p>
            <p>GST Amt: {formatCurrencyInr(row.calc.gstAmount)}</p>
          </div>
          <p className={styles.muted}>Edits are auto-saved locally in this session to prevent accidental loss.</p>
        </div>

        <div className={styles.editorFooterActions}>
          <button type="button" className={styles.secondary} onClick={props.onBackHome}>Done Editing</button>
        </div>
      </div>
    </section>
  );
}
