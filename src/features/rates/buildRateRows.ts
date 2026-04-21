import type { CalcSettings } from '../../utils/calc';
import { calculateRate, getDefaultDraft } from '../../utils/calc';
import { makeRowKey } from '../../utils/keys';
import type {
  LatestHistoryItem,
  ProductRow,
  RateBasis,
  RateDraft,
  RateViewRow,
  SnapshotItem
} from '../../types/rate';

function normalizeActionTag(value: unknown): string {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
}

export function buildRateRows(input: {
  products: ProductRow[];
  rowDrafts: Record<string, RateDraft>;
  snapshotByRowKey?: Record<string, SnapshotItem>;
  latestHistoryByRowKey?: Record<string, LatestHistoryItem>;
  settings: CalcSettings;
  rateBasis: RateBasis;
}) {
  const snapshotMap = input.snapshotByRowKey || {};
  const historyMap = input.latestHistoryByRowKey || {};
  const defaultNetCd = Number(input.settings.DEFAULT_NET_CD_PERCENT ?? 5);

  return input.products.map((product) => {
    const rowKey = makeRowKey(product.category, product.product);
    const snapshot = snapshotMap[rowKey];
    const latestHistory = historyMap[rowKey] || null;

    const draft = input.rowDrafts[rowKey] || getDefaultDraft(defaultNetCd);

    const resolvedPaymentTerms = snapshot?.paymentTerms || product.paymentTerms;
    const resolvedLatest = snapshot ? snapshot.latestListPrice : product.latestListPrice;
    const resolvedLatestWef = snapshot ? snapshot.latestWEF : product.latestWEF;
    const resolvedPrevious = snapshot ? snapshot.previousListPrice : product.previousListPrice;
    const resolvedPreviousWef = snapshot ? snapshot.previousWEF : product.previousWEF;

    const sourceListPrice = input.rateBasis === 'OLD' ? resolvedPrevious : resolvedLatest;
    const sourceWEF = input.rateBasis === 'OLD' ? resolvedPreviousWef : resolvedLatestWef;

    const calc = calculateRate(sourceListPrice, resolvedPaymentTerms, draft, input.settings);

    const actionTag = normalizeActionTag(latestHistory?.lastActionTag);

    return {
      rowKey,
      category: product.category,
      product: product.product,
      paymentTerms: resolvedPaymentTerms,
      latestListPrice: resolvedLatest,
      latestWEF: resolvedLatestWef,
      previousListPrice: resolvedPrevious,
      previousWEF: resolvedPreviousWef,
      sourceListPrice,
      sourceWEF,
      draft,
      calc,
      locked: actionTag === 'PARTY_AGREED',
      lockActionTag: actionTag,
      lockTimestamp: latestHistory?.lastTimestamp || '',
      lockUserEmail: latestHistory?.lastUserEmail || ''
    } as RateViewRow;
  });
}
