import type {
  CdMode,
  FreightMode,
  GstMode,
  OtherChargesMode,
  RateCalc,
  RateDraft
} from '../types/rate';
import { round2, toNumber } from './format';

const GST_MODES: GstMode[] = ['PAID', 'EXTRA'];
const FREIGHT_MODES: FreightMode[] = ['EXTRA', 'FOR', 'HALF_HALF'];
const CD_MODES: CdMode[] = ['NET_RATES', 'PERCENT'];
const OTHER_CHARGES_MODES: OtherChargesMode[] = ['NONE', 'EXTRA', 'INCLUDED'];

function normalizeEnum<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  const normalized = String(value || '').trim().toUpperCase() as T;
  return allowed.includes(normalized) ? normalized : fallback;
}

export interface CalcSettings {
  TD_PERCENT?: number;
  DEFAULT_NET_CD_PERCENT?: number;
  GST_15?: number;
  GST_30?: number;
}

export interface NormalizedDraft {
  specialDiscPct: number;
  gstMode: GstMode;
  freightMode: FreightMode;
  cdMode: CdMode;
  cdPercent: number | null;
  defaultNetCdPercent: number;
  otherChargesMode: OtherChargesMode;
  specialDiscInvalid: boolean;
  cdPercentMissing: boolean;
  cdPercentInvalid: boolean;
  cdPercentTooHigh: boolean;
}

export function getDefaultDraft(defaultNetCd: number): RateDraft {
  return {
    specialDiscPctInput: '0',
    gstMode: 'EXTRA',
    freightMode: 'FOR',
    cdMode: 'NET_RATES',
    cdPercentInput: String(round2(defaultNetCd)),
    otherChargesMode: 'NONE',
    ownerChecked: false,
    finalActionChecked: false
  };
}

export function getGstPercent(paymentTerms: number, settings: CalcSettings): number {
  if (paymentTerms === 15) {
    return round2(settings.GST_15 ?? 18);
  }
  if (paymentTerms === 30) {
    return round2(settings.GST_30 ?? 7.2);
  }
  return 0;
}

export function normalizeDraft(draft: RateDraft, settings: CalcSettings): NormalizedDraft {
  const specialDiscRaw = String(draft.specialDiscPctInput || '').trim();
  const specialDiscNum = specialDiscRaw === '' ? 0 : Number(specialDiscRaw);
  const specialDiscInvalid = !Number.isFinite(specialDiscNum) || specialDiscNum < 0;

  const gstMode = normalizeEnum(draft.gstMode, GST_MODES, 'EXTRA');
  const freightMode = normalizeEnum(draft.freightMode, FREIGHT_MODES, 'FOR');
  const cdMode = normalizeEnum(draft.cdMode, CD_MODES, 'NET_RATES');
  const otherChargesMode = normalizeEnum(draft.otherChargesMode, OTHER_CHARGES_MODES, 'NONE');

  const defaultNetCdPercent = toNumber(settings.DEFAULT_NET_CD_PERCENT, 5);

  const cdPercentRaw = String(draft.cdPercentInput || '').trim();
  const cdPercentNum = cdPercentRaw === '' ? null : Number(cdPercentRaw);
  const cdPercentMissing = cdMode === 'PERCENT' && cdPercentRaw === '';
  const cdPercentInvalid =
    cdMode === 'PERCENT' &&
    (cdPercentNum === null || !Number.isFinite(cdPercentNum) || cdPercentNum < 0);
  const cdPercentTooHigh = cdMode === 'PERCENT' && cdPercentNum !== null && cdPercentNum >= 100;

  return {
    specialDiscPct: specialDiscInvalid ? 0 : round2(specialDiscNum),
    gstMode,
    freightMode,
    cdMode,
    cdPercent:
      cdMode === 'NET_RATES'
        ? round2(defaultNetCdPercent)
        : cdPercentMissing || cdPercentInvalid
          ? null
          : round2(cdPercentNum as number),
    defaultNetCdPercent: round2(defaultNetCdPercent),
    otherChargesMode,
    specialDiscInvalid,
    cdPercentMissing,
    cdPercentInvalid,
    cdPercentTooHigh
  };
}

export function calculateRate(
  latestListPrice: number | null,
  paymentTerms: number,
  draft: RateDraft,
  settings: CalcSettings
): RateCalc {
  if (
    latestListPrice === null ||
    latestListPrice === undefined ||
    !Number.isFinite(Number(latestListPrice))
  ) {
    return {
      tdPercent: round2(settings.TD_PERCENT ?? 20),
      tdRate: 0,
      afterSpecialDiscRate: 0,
      specialDiscPct: 0,
      gstPercent: getGstPercent(paymentTerms, settings),
      gstAmount: 0,
      appliedCdPercent: 0,
      finalRate: null,
      invalidFinalRate: true,
      cdLessRate: null,
      netEquivalent: null
    };
  }

  const normalized = normalizeDraft(draft, settings);
  const tdPercent = round2(settings.TD_PERCENT ?? 20);

  const tdRate = round2(latestListPrice * (1 - tdPercent / 100));
  const afterSpecialDiscRate = round2(tdRate * (1 - normalized.specialDiscPct / 100));

  const gstPercent = getGstPercent(paymentTerms, settings);
  const gstAmount = normalized.gstMode === 'PAID'
    ? round2(afterSpecialDiscRate * (gstPercent / 100))
    : 0;

  const appliedCdPercent = normalized.cdMode === 'NET_RATES'
    ? normalized.defaultNetCdPercent
    : round2(normalized.cdPercent ?? 0);

  let finalRate: number | null = null;
  let cdLessRate: number | null = null;
  let netEquivalent: number | null = null;
  let invalidFinalRate = false;

  if (normalized.gstMode === 'EXTRA' && normalized.cdMode === 'PERCENT') {
    finalRate = round2(afterSpecialDiscRate);
  } else if (normalized.gstMode === 'EXTRA' && normalized.cdMode === 'NET_RATES') {
    finalRate = round2(afterSpecialDiscRate * (1 - normalized.defaultNetCdPercent / 100));
  } else if (normalized.gstMode === 'PAID' && normalized.cdMode === 'NET_RATES') {
    cdLessRate = round2(afterSpecialDiscRate * (1 - normalized.defaultNetCdPercent / 100));
    finalRate = round2(cdLessRate + gstAmount);
  } else {
    const denominator = 1 - appliedCdPercent / 100;
    if (denominator <= 0) {
      invalidFinalRate = true;
      finalRate = null;
    } else {
      cdLessRate = round2(afterSpecialDiscRate * denominator);
      netEquivalent = round2(cdLessRate + gstAmount);
      finalRate = round2(netEquivalent / denominator);
    }
  }

  return {
    tdPercent,
    tdRate,
    afterSpecialDiscRate,
    specialDiscPct: normalized.specialDiscPct,
    gstPercent,
    gstAmount,
    appliedCdPercent,
    finalRate,
    invalidFinalRate:
      invalidFinalRate ||
      normalized.specialDiscInvalid ||
      normalized.cdPercentInvalid ||
      normalized.cdPercentTooHigh,
    cdLessRate,
    netEquivalent
  };
}
