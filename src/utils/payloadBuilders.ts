import type { RateViewRow, SourceMode } from '../types/rate';

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toText(value: unknown): string {
  return String(value ?? '').trim();
}

function normalizeSourceMode(mode: unknown): SourceMode {
  return String(mode || '').toUpperCase() === 'SNAPSHOT' ? 'SNAPSHOT' : 'FRESH';
}

function buildItemPayload(row: RateViewRow) {
  const cdPercent = row.draft.cdMode === 'PERCENT'
    ? toNumber(row.draft.cdPercentInput, 0)
    : 0;

  return {
    category: toText(row.category),
    product: toText(row.product),
    paymentTerms: toNumber(row.paymentTerms, 0),
    latestListPrice: toNumber(row.sourceListPrice ?? row.latestListPrice, 0),
    latestWEF: toText(row.sourceWEF || row.latestWEF),
    previousListPrice:
      row.previousListPrice === null || row.previousListPrice === undefined
        ? ''
        : toNumber(row.previousListPrice, 0),
    previousWEF: toText(row.previousWEF),
    specialDiscPct: toNumber(row.draft.specialDiscPctInput, 0),
    GSTMode: toText(row.draft.gstMode),
    FreightMode: toText(row.draft.freightMode),
    CDMode: toText(row.draft.cdMode),
    cdPercent,
    ownerChecked: Boolean(row.draft.ownerChecked),
    finalActionChecked: Boolean(row.draft.finalActionChecked)
  };
}

export function buildOwnerApprovalPayload(input: {
  partyName: string;
  userEmail: string;
  notes: string;
  sourceMode: SourceMode;
  selectedRows: RateViewRow[];
}) {
  return {
    partyName: toText(input.partyName),
    userEmail: toText(input.userEmail).toLowerCase(),
    notes: toText(input.notes),
    sourceMode: normalizeSourceMode(input.sourceMode),
    items: input.selectedRows.map((row) => buildItemPayload(row))
  };
}

export function buildFinalActionPayload(input: {
  partyName: string;
  userEmail: string;
  notes: string;
  sourceMode: SourceMode;
  actionTag: 'PARTY_AGREED' | 'DISPATCHED';
  selectedRows: RateViewRow[];
}) {
  return {
    partyName: toText(input.partyName),
    userEmail: toText(input.userEmail).toLowerCase(),
    notes: toText(input.notes),
    sourceMode: normalizeSourceMode(input.sourceMode),
    actionTag: input.actionTag,
    items: input.selectedRows.map((row) => buildItemPayload(row))
  };
}
