import {
  Chip,
  EmptyState,
  ErrorState,
  RateCard,
  SearchInput,
  SegmentedControl,
  SkeletonList
} from '../components';
import type { RateFilters, RateBasis, RateViewRow } from '../types/rate';
import styles from './Screen.module.css';

interface RatesHomeScreenProps {
  selectedParty: string;
  onOpenPartyPicker: () => void;
  rateBasis: RateBasis;
  onRateBasisChange: (basis: RateBasis) => void;
  search: string;
  onSearchChange: (value: string) => void;
  filters: RateFilters;
  categoryOptions: string[];
  onFiltersChange: (patch: Partial<RateFilters>) => void;
  onResetFilters: () => void;
  rows: RateViewRow[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onEditRow: (rowKey: string) => void;
  onToggleOwner: (rowKey: string, checked: boolean) => void;
  onToggleFinal: (rowKey: string, checked: boolean) => void;
}

export function RatesHomeScreen(props: RatesHomeScreenProps) {
  const lockedCount = props.rows.filter((row) => row.locked).length;

  return (
    <section className={styles.root}>
      <div className={styles.partySummaryCard}>
        <div>
          <p className={styles.kicker}>Selected Party</p>
          <h2 className={styles.partyName}>{props.selectedParty || 'No party selected'}</h2>
          <p className={styles.muted}>Locked products: {lockedCount} of {props.rows.length}</p>
        </div>
        <button type="button" className={styles.secondary} onClick={props.onOpenPartyPicker}>Change Party</button>
      </div>

      <div className={styles.card}>
        <SegmentedControl<RateBasis>
          value={props.rateBasis}
          onChange={props.onRateBasisChange}
          items={[
            { value: 'LATEST', label: 'Latest List' },
            { value: 'OLD', label: 'Old List' }
          ]}
        />

        <SearchInput value={props.search} onChange={props.onSearchChange} placeholder="Search product" />

        <div className={styles.filterRow}>
          <SegmentedControl<'ALL' | 'LOCKED' | 'UNLOCKED'>
            value={props.filters.lockStatus}
            onChange={(value) => props.onFiltersChange({ lockStatus: value })}
            items={[
              { value: 'ALL', label: 'All' },
              { value: 'LOCKED', label: 'Locked' },
              { value: 'UNLOCKED', label: 'Unlocked' }
            ]}
          />
          <button type="button" className={styles.ghost} onClick={props.onResetFilters}>Reset Filters</button>
        </div>

        {props.categoryOptions.length > 0 ? (
          <div className={styles.chipGroup}>
            <Chip
              selected={props.filters.category === 'ALL'}
              onClick={() => props.onFiltersChange({ category: 'ALL' })}
            >
              All Categories
            </Chip>
            {props.categoryOptions.map((category) => (
              <Chip
                key={category}
                selected={props.filters.category === category}
                onClick={() => props.onFiltersChange({ category })}
              >
                {category}
              </Chip>
            ))}
          </div>
        ) : null}

        <div className={styles.chipGroup}>
          <Chip
            selected={props.filters.freightMode === 'ALL'}
            onClick={() => props.onFiltersChange({ freightMode: 'ALL' })}
          >
            All Freight
          </Chip>
          <Chip
            selected={props.filters.freightMode === 'FOR'}
            onClick={() => props.onFiltersChange({ freightMode: 'FOR' })}
          >
            FOR
          </Chip>
          <Chip
            selected={props.filters.freightMode === 'EXTRA'}
            onClick={() => props.onFiltersChange({ freightMode: 'EXTRA' })}
          >
            Freight Extra
          </Chip>
          <Chip
            selected={props.filters.freightMode === 'HALF_HALF'}
            onClick={() => props.onFiltersChange({ freightMode: 'HALF_HALF' })}
          >
            Half/Half
          </Chip>
        </div>

        <div className={styles.chipGroup}>
          <Chip
            selected={props.filters.cdMode === 'ALL'}
            onClick={() => props.onFiltersChange({ cdMode: 'ALL' })}
          >
            All CD
          </Chip>
          <Chip
            selected={props.filters.cdMode === 'NET_RATES'}
            onClick={() => props.onFiltersChange({ cdMode: 'NET_RATES' })}
          >
            Net Rates
          </Chip>
          <Chip
            selected={props.filters.cdMode === 'PERCENT'}
            onClick={() => props.onFiltersChange({ cdMode: 'PERCENT' })}
          >
            Percent CD
          </Chip>
        </div>
      </div>

      {props.error ? <ErrorState title="Unable to load products" message={props.error} onRetry={props.onRetry} /> : null}

      {props.loading ? (
        <SkeletonList count={4} />
      ) : props.rows.length === 0 ? (
        <EmptyState title="No products found" message="Try a broader search or clear filters." />
      ) : (
        <div className={styles.stack}>
          {props.rows.map((row) => (
            <RateCard
              key={row.rowKey}
              row={row}
              onEdit={() => props.onEditRow(row.rowKey)}
              onToggleOwner={(checked) => props.onToggleOwner(row.rowKey, checked)}
              onToggleFinal={(checked) => props.onToggleFinal(row.rowKey, checked)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
