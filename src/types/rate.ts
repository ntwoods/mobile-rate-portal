export type RateBasis = 'LATEST' | 'OLD';

export type GstMode = 'PAID' | 'EXTRA';
export type FreightMode = 'EXTRA' | 'FOR' | 'HALF_HALF';
export type CdMode = 'NET_RATES' | 'PERCENT';
export type OtherChargesMode = 'NONE' | 'EXTRA' | 'INCLUDED';

export type SaveActionTag = 'OWNER_APPROVED' | 'PARTY_AGREED' | 'DISPATCHED';
export type SourceMode = 'FRESH' | 'SNAPSHOT';

export type LockStatusFilter = 'ALL' | 'LOCKED' | 'UNLOCKED';

export interface RateFilters {
  lockStatus: LockStatusFilter;
  category: string;
  freightMode: 'ALL' | FreightMode;
  cdMode: 'ALL' | CdMode;
}

export interface Party {
  partyName: string;
  active: boolean;
  sortOrder: number;
  notes: string;
}

export interface ProductRow {
  category: string;
  product: string;
  paymentTerms: number;
  latestListPrice: number;
  latestWEF: string;
  previousListPrice: number | null;
  previousWEF: string;
}

export interface SnapshotRef {
  refKey: string;
  snapshotDateTime: string;
  actionTag: string;
  itemCount: number;
  userEmail: string;
}

export interface SnapshotItem {
  rowKey: string;
  category: string;
  product: string;
  paymentTerms: number;
  latestListPrice: number;
  latestWEF: string;
  previousListPrice: number | null;
  previousWEF: string;
  specialDiscPct: number;
  gstMode: GstMode;
  freightMode: FreightMode;
  cdMode: CdMode;
  cdPercent: number;
  finalRate: number;
  ownerChecked: boolean;
  finalActionChecked: boolean;
}

export interface LatestHistoryItem {
  rowKey: string;
  category: string;
  product: string;
  lastRefKey: string;
  lastActionTag: string;
  lastTimestamp: string;
  lastUserEmail: string;
  lastFinalRate: number;
}

export interface RateDraft {
  specialDiscPctInput: string;
  gstMode: GstMode;
  freightMode: FreightMode;
  cdMode: CdMode;
  cdPercentInput: string;
  otherChargesMode: OtherChargesMode;
  ownerChecked: boolean;
  finalActionChecked: boolean;
}

export interface RateCalc {
  tdPercent: number;
  tdRate: number;
  afterSpecialDiscRate: number;
  specialDiscPct: number;
  gstPercent: number;
  gstAmount: number;
  appliedCdPercent: number;
  finalRate: number | null;
  invalidFinalRate: boolean;
  cdLessRate: number | null;
  netEquivalent: number | null;
}

export interface RateViewRow extends ProductRow {
  rowKey: string;
  sourceListPrice: number | null;
  sourceWEF: string;
  draft: RateDraft;
  calc: RateCalc;
  locked: boolean;
  lockActionTag: string;
  lockTimestamp: string;
  lockUserEmail: string;
}

export interface UserRoleState {
  email: string;
  name: string;
  role: string;
  active: boolean;
  found: boolean;
  isAdmin: boolean;
}
