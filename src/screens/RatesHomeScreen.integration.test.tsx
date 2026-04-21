import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RatesHomeScreen } from './RatesHomeScreen';
import type { RateViewRow } from '../types/rate';
import { getDefaultDraft } from '../utils/calc';

function buildRow(overrides: Partial<RateViewRow>): RateViewRow {
  return {
    rowKey: 'paint|primer_x',
    category: 'Paint',
    product: 'Primer X',
    paymentTerms: 15,
    latestListPrice: 1000,
    latestWEF: '2026-01-01',
    previousListPrice: 900,
    previousWEF: '2025-10-01',
    sourceListPrice: 1000,
    sourceWEF: '2026-01-01',
    draft: getDefaultDraft(5),
    calc: {
      tdPercent: 20,
      tdRate: 800,
      afterSpecialDiscRate: 800,
      specialDiscPct: 0,
      gstPercent: 18,
      gstAmount: 0,
      appliedCdPercent: 5,
      finalRate: 760,
      invalidFinalRate: false,
      cdLessRate: null,
      netEquivalent: null
    },
    locked: false,
    lockActionTag: '',
    lockTimestamp: '',
    lockUserEmail: '',
    ...overrides
  };
}

describe('RatesHomeScreen integration', () => {
  it('supports quick edit and check toggles on product cards', async () => {
    const user = userEvent.setup();

    const onEditRow = vi.fn();
    const onToggleOwner = vi.fn();
    const onToggleFinal = vi.fn();

    render(
      <RatesHomeScreen
        selectedParty="Apollo Retail"
        onOpenPartyPicker={vi.fn()}
        rateBasis="LATEST"
        onRateBasisChange={vi.fn()}
        search=""
        onSearchChange={vi.fn()}
        filters={{ lockStatus: 'ALL', category: 'ALL', freightMode: 'ALL', cdMode: 'ALL' }}
        categoryOptions={['Paint']}
        onFiltersChange={vi.fn()}
        onResetFilters={vi.fn()}
        rows={[buildRow({})]}
        loading={false}
        error=""
        onRetry={vi.fn()}
        onEditRow={onEditRow}
        onToggleOwner={onToggleOwner}
        onToggleFinal={onToggleFinal}
      />
    );

    await user.click(screen.getByRole('button', { name: /quick edit/i }));
    expect(onEditRow).toHaveBeenCalledWith('paint|primer_x');

    await user.click(screen.getByRole('checkbox', { name: /save snapshot/i }));
    expect(onToggleOwner).toHaveBeenCalledWith('paint|primer_x', true);

    await user.click(screen.getByRole('checkbox', { name: /party agreed/i }));
    expect(onToggleFinal).toHaveBeenCalledWith('paint|primer_x', true);
  });
});
