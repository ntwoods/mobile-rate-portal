import { apiClient } from './apiClient';
import { API_ACTIONS } from './config';
import type {
  LatestHistoryItem,
  Party,
  ProductRow,
  SnapshotItem,
  SnapshotRef,
  UserRoleState
} from '../types/rate';
import { makeRowKey } from '../utils/keys';

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toText(value: unknown): string {
  return String(value ?? '').trim();
}

function toBool(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return value === 1;
  }
  const text = String(value ?? '').trim().toLowerCase();
  return ['true', '1', 'yes', 'y'].includes(text);
}

export async function getHealth() {
  const res = await apiClient.get<Record<string, unknown>>(API_ACTIONS.HEALTH);
  return res.data || {};
}

export async function getBootstrap() {
  const res = await apiClient.get<{
    settings?: Record<string, unknown>;
    parties?: Array<Record<string, unknown>>;
    metadata?: Record<string, unknown>;
  }>(API_ACTIONS.BOOTSTRAP);

  const data = res.data || {};
  const settings = data.settings && typeof data.settings === 'object' ? data.settings : {};

  const parties = Array.isArray(data.parties)
    ? data.parties
        .map((item) => ({
          partyName: toText(item.partyName ?? item.PartyName),
          active: toBool(item.active ?? item.Active ?? true),
          sortOrder: toNumber(item.sortOrder ?? item.SortOrder, 999999),
          notes: toText(item.notes ?? item.Notes)
        }))
        .filter((item) => item.partyName && item.active)
        .sort((a, b) => (a.sortOrder - b.sortOrder) || a.partyName.localeCompare(b.partyName))
    : [];

  return {
    settings,
    parties: parties as Party[],
    metadata: data.metadata || {}
  };
}

export async function getProducts(search = ''): Promise<ProductRow[]> {
  const res = await apiClient.get<{ products?: Array<Record<string, unknown>> }>(API_ACTIONS.GET_PRODUCTS, search ? { search } : {});
  const source = Array.isArray(res.data?.products) ? res.data?.products : [];

  return source
    .map((item) => {
      const category = toText(item.category ?? item.Category);
      const product = toText(item.product ?? item.Product);
      const paymentTerms = toNumber(item.paymentTerms ?? item.PaymentTerms, 0);
      if (!category || !product || !paymentTerms) {
        return null;
      }

      const prev = item.previousListPrice ?? item.PreviousListPrice;
      return {
        category,
        product,
        paymentTerms,
        latestListPrice: toNumber(item.latestListPrice ?? item.LatestListPrice, 0),
        latestWEF: toText(item.latestWEF ?? item.LatestWEF),
        previousListPrice: prev === null || prev === undefined || prev === '' ? null : toNumber(prev, 0),
        previousWEF: toText(item.previousWEF ?? item.PreviousWEF)
      } as ProductRow;
    })
    .filter((item): item is ProductRow => Boolean(item));
}

export async function getPartySnapshots(partyName: string): Promise<SnapshotRef[]> {
  if (!partyName.trim()) {
    return [];
  }
  const res = await apiClient.get<{ snapshots?: Array<Record<string, unknown>> }>(API_ACTIONS.GET_PARTY_SNAPSHOTS, { partyName });
  const source = Array.isArray(res.data?.snapshots) ? res.data?.snapshots : [];

  return source.map((item) => ({
    refKey: toText(item.refKey ?? item.RefKey),
    snapshotDateTime: toText(item.snapshotDateTime ?? item.SnapshotDateTime),
    actionTag: toText(item.actionTag ?? item.ActionTag),
    itemCount: toNumber(item.itemCount ?? item.ItemCount, 0),
    userEmail: toText(item.userEmail ?? item.UserEmail)
  })).filter((item) => item.refKey);
}

export async function getSnapshotByRef(refKey: string): Promise<SnapshotItem[]> {
  if (!refKey.trim()) {
    return [];
  }
  const res = await apiClient.get<{ items?: Array<Record<string, unknown>> }>(API_ACTIONS.GET_SNAPSHOT_BY_REF, { refKey });
  const source = Array.isArray(res.data?.items) ? res.data?.items : [];

  return source.map((item) => {
    const category = toText(item.category ?? item.Category);
    const product = toText(item.product ?? item.Product);
    return {
      rowKey: makeRowKey(category, product),
      category,
      product,
      paymentTerms: toNumber(item.paymentTerms ?? item.PaymentTerms, 0),
      latestListPrice: toNumber(item.latestListPrice ?? item.LatestListPrice, 0),
      latestWEF: toText(item.latestWEF ?? item.LatestWEF),
      previousListPrice: (() => {
        const prev = item.previousListPrice ?? item.PreviousListPrice;
        if (prev === null || prev === undefined || prev === '') {
          return null;
        }
        return toNumber(prev, 0);
      })(),
      previousWEF: toText(item.previousWEF ?? item.PreviousWEF),
      specialDiscPct: toNumber(item.specialDiscPct ?? item.SpecialDiscPct, 0),
      gstMode: toText(item.gstMode ?? item.GSTMode).toUpperCase() as SnapshotItem['gstMode'],
      freightMode: toText(item.freightMode ?? item.FreightMode).toUpperCase() as SnapshotItem['freightMode'],
      cdMode: toText(item.cdMode ?? item.CDMode).toUpperCase() as SnapshotItem['cdMode'],
      cdPercent: toNumber(item.cdPercent ?? item.CDPercent, 0),
      finalRate: toNumber(item.finalRate ?? item.FinalRate, 0),
      ownerChecked: toBool(item.ownerChecked ?? item.OwnerChecked),
      finalActionChecked: toBool(item.finalActionChecked ?? item.FinalActionChecked)
    };
  }).filter((item) => item.category && item.product);
}

export async function getLatestHistory(partyName: string): Promise<LatestHistoryItem[]> {
  if (!partyName.trim()) {
    return [];
  }
  const res = await apiClient.get<{ items?: Array<Record<string, unknown>> }>(API_ACTIONS.GET_PARTY_LATEST_HISTORY, { partyName });
  const source = Array.isArray(res.data?.items) ? res.data?.items : [];

  return source.map((item) => {
    const category = toText(item.category ?? item.Category);
    const product = toText(item.product ?? item.Product);
    return {
      rowKey: makeRowKey(category, product),
      category,
      product,
      lastRefKey: toText(item.lastRefKey ?? item.LastRefKey),
      lastActionTag: toText(item.lastActionTag ?? item.LastActionTag),
      lastTimestamp: toText(item.lastTimestamp ?? item.LastTimestamp),
      lastUserEmail: toText(item.lastUserEmail ?? item.LastUserEmail),
      lastFinalRate: toNumber(item.lastFinalRate ?? item.LastFinalRate, 0)
    } as LatestHistoryItem;
  }).filter((item) => item.category && item.product);
}

export async function saveOwnerApproval(payload: Record<string, unknown>) {
  const res = await apiClient.post<Record<string, unknown>>(API_ACTIONS.SAVE_OWNER_APPROVAL, payload);
  return res.data || {};
}

export async function saveFinalAction(payload: Record<string, unknown>) {
  const res = await apiClient.post<Record<string, unknown>>(API_ACTIONS.SAVE_FINAL_ACTION, payload);
  return res.data || {};
}

export async function getCurrentUserRole(userEmail: string): Promise<UserRoleState> {
  const email = userEmail.trim().toLowerCase();
  if (!email) {
    return {
      email: '',
      name: '',
      role: 'USER',
      active: false,
      found: false,
      isAdmin: false
    };
  }

  const res = await apiClient.get<Record<string, unknown>>(API_ACTIONS.GET_CURRENT_USER_ROLE, { userEmail: email });
  const data = res.data || {};
  const role = toText(data.role || 'USER').toUpperCase();
  const active = toBool(data.active);
  return {
    email: toText(data.email || email).toLowerCase(),
    name: toText(data.name),
    role,
    active,
    found: toBool(data.found),
    isAdmin: active && role === 'ADMIN'
  };
}
