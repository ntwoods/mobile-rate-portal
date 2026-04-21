import { describe, expect, it } from 'vitest';
import { calculateRate, getDefaultDraft } from './calc';
import type { RateDraft } from '../types/rate';

const settings = {
  TD_PERCENT: 20,
  DEFAULT_NET_CD_PERCENT: 5,
  GST_15: 18,
  GST_30: 7.2
};

function makeDraft(patch: Partial<RateDraft>): RateDraft {
  return {
    ...getDefaultDraft(settings.DEFAULT_NET_CD_PERCENT),
    ...patch
  };
}

describe('calculateRate', () => {
  it('calculates EXTRA + NET_RATES as legacy flow', () => {
    const result = calculateRate(1000, 15, makeDraft({ gstMode: 'EXTRA', cdMode: 'NET_RATES' }), settings);
    expect(result.tdRate).toBe(800);
    expect(result.afterSpecialDiscRate).toBe(800);
    expect(result.finalRate).toBe(760);
    expect(result.invalidFinalRate).toBe(false);
  });

  it('calculates PAID + NET_RATES as legacy flow', () => {
    const result = calculateRate(1000, 15, makeDraft({ gstMode: 'PAID', cdMode: 'NET_RATES' }), settings);
    expect(result.gstAmount).toBe(144);
    expect(result.cdLessRate).toBe(760);
    expect(result.finalRate).toBe(904);
  });

  it('calculates PAID + PERCENT as legacy flow', () => {
    const result = calculateRate(
      1000,
      15,
      makeDraft({ gstMode: 'PAID', cdMode: 'PERCENT', cdPercentInput: '10' }),
      settings
    );
    expect(result.cdLessRate).toBe(720);
    expect(result.netEquivalent).toBe(864);
    expect(result.finalRate).toBe(960);
  });

  it('marks invalid final rate for PERCENT CD >= 100', () => {
    const result = calculateRate(
      1000,
      15,
      makeDraft({ gstMode: 'PAID', cdMode: 'PERCENT', cdPercentInput: '100' }),
      settings
    );
    expect(result.finalRate).toBeNull();
    expect(result.invalidFinalRate).toBe(true);
  });

  it('returns invalid when list price is missing', () => {
    const result = calculateRate(null, 15, makeDraft({}), settings);
    expect(result.finalRate).toBeNull();
    expect(result.invalidFinalRate).toBe(true);
  });
});
