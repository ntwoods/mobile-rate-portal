import { describe, expect, it } from 'vitest';
import { buildRateRows } from './buildRateRows';
import { getDefaultDraft } from '../../utils/calc';

const settings = {
  TD_PERCENT: 20,
  DEFAULT_NET_CD_PERCENT: 5,
  GST_15: 18,
  GST_30: 7.2
};

describe('buildRateRows integration', () => {
  it('applies snapshot values, history lock metadata, and old list basis', () => {
    const rows = buildRateRows({
      products: [{
        category: 'Paint',
        product: 'Primer X',
        paymentTerms: 15,
        latestListPrice: 1000,
        latestWEF: '2026-01-01',
        previousListPrice: 950,
        previousWEF: '2025-09-01'
      }],
      rowDrafts: {},
      snapshotByRowKey: {
        'paint|primer_x': {
          rowKey: 'paint|primer_x',
          category: 'Paint',
          product: 'Primer X',
          paymentTerms: 30,
          latestListPrice: 1100,
          latestWEF: '2026-03-01',
          previousListPrice: 1020,
          previousWEF: '2025-12-01',
          specialDiscPct: 3,
          gstMode: 'EXTRA',
          freightMode: 'FOR',
          cdMode: 'NET_RATES',
          cdPercent: 5,
          finalRate: 0,
          ownerChecked: false,
          finalActionChecked: false
        }
      },
      latestHistoryByRowKey: {
        'paint|primer_x': {
          rowKey: 'paint|primer_x',
          category: 'Paint',
          product: 'Primer X',
          lastRefKey: 'rate_1',
          lastActionTag: 'PARTY_AGREED',
          lastTimestamp: '2026-04-21T10:30:00.000Z',
          lastUserEmail: 'user@example.com',
          lastFinalRate: 900
        }
      },
      settings,
      rateBasis: 'OLD'
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].paymentTerms).toBe(30);
    expect(rows[0].sourceListPrice).toBe(1020);
    expect(rows[0].locked).toBe(true);
    expect(rows[0].lockUserEmail).toBe('user@example.com');
    expect(rows[0].draft).toEqual(getDefaultDraft(5));
  });
});
