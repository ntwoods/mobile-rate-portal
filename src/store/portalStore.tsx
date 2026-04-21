import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { Dispatch, PropsWithChildren } from 'react';
import type { CdMode, FreightMode, RateBasis, RateDraft, RateFilters } from '../types/rate';
import { getDefaultDraft } from '../utils/calc';
import { logError } from '../utils/logger';

const STATE_STORAGE_KEY = 'mobile.portal.state.v2';

export type AppTab = 'home' | 'editor' | 'review' | 'snapshots' | 'history' | 'profile';

export interface PortalState {
  activeTab: AppTab;
  selectedParty: string;
  rateBasis: RateBasis;
  search: string;
  selectedRowKey: string;
  selectedSnapshotRef: string;
  lockNote: string;
  filters: RateFilters;
  rowDrafts: Record<string, RateDraft>;
}

export type PortalAction =
  | { type: 'set_tab'; value: AppTab }
  | { type: 'set_party'; value: string }
  | { type: 'set_basis'; value: RateBasis }
  | { type: 'set_search'; value: string }
  | { type: 'set_selected_row'; value: string }
  | { type: 'set_selected_snapshot'; value: string }
  | { type: 'set_lock_note'; value: string }
  | { type: 'set_filters'; patch: Partial<RateFilters> }
  | { type: 'reset_filters' }
  | { type: 'patch_row'; rowKey: string; patch: Partial<RateDraft>; defaultNetCd: number }
  | { type: 'apply_snapshot_drafts'; rowDrafts: Record<string, Partial<RateDraft>>; defaultNetCd: number }
  | { type: 'clear_checked'; selectionType: 'owner' | 'final'; rowKeys: string[]; defaultNetCd: number }
  | { type: 'reset_row'; rowKey: string; defaultNetCd: number };

const defaultFilters: RateFilters = {
  lockStatus: 'ALL',
  category: 'ALL',
  freightMode: 'ALL',
  cdMode: 'ALL'
};

const initialState: PortalState = {
  activeTab: 'home',
  selectedParty: '',
  rateBasis: 'LATEST',
  search: '',
  selectedRowKey: '',
  selectedSnapshotRef: '',
  lockNote: '',
  filters: defaultFilters,
  rowDrafts: {}
};

function normalizeEnum<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  const normalized = String(value || '').trim().toUpperCase() as T;
  return allowed.includes(normalized) ? normalized : fallback;
}

function normalizeTab(value: unknown): AppTab {
  const normalized = String(value || '').trim().toLowerCase();
  const allowed: AppTab[] = ['home', 'editor', 'review', 'snapshots', 'history', 'profile'];
  return allowed.includes(normalized as AppTab) ? (normalized as AppTab) : 'home';
}

function normalizeDraft(raw: Partial<RateDraft>, defaultNetCd: number): RateDraft {
  const base = getDefaultDraft(defaultNetCd);
  return {
    specialDiscPctInput: String(raw.specialDiscPctInput ?? base.specialDiscPctInput),
    gstMode: normalizeEnum(raw.gstMode, ['PAID', 'EXTRA'], base.gstMode),
    freightMode: normalizeEnum(raw.freightMode, ['EXTRA', 'FOR', 'HALF_HALF'], base.freightMode),
    cdMode: normalizeEnum(raw.cdMode, ['NET_RATES', 'PERCENT'], base.cdMode),
    cdPercentInput: String(raw.cdPercentInput ?? base.cdPercentInput),
    otherChargesMode: normalizeEnum(raw.otherChargesMode, ['NONE', 'EXTRA', 'INCLUDED'], base.otherChargesMode),
    ownerChecked: Boolean(raw.ownerChecked),
    finalActionChecked: Boolean(raw.finalActionChecked)
  };
}

function ensureDraft(drafts: Record<string, RateDraft>, rowKey: string, defaultNetCd: number): RateDraft {
  return drafts[rowKey] || getDefaultDraft(defaultNetCd);
}

function normalizeFilters(raw: unknown): RateFilters {
  if (!raw || typeof raw !== 'object') {
    return defaultFilters;
  }

  const value = raw as Partial<RateFilters>;
  return {
    lockStatus: normalizeEnum(value.lockStatus, ['ALL', 'LOCKED', 'UNLOCKED'], 'ALL'),
    category: String(value.category || 'ALL').trim() || 'ALL',
    freightMode: normalizeEnum(value.freightMode as FreightMode | 'ALL', ['ALL', 'EXTRA', 'FOR', 'HALF_HALF'], 'ALL'),
    cdMode: normalizeEnum(value.cdMode as CdMode | 'ALL', ['ALL', 'NET_RATES', 'PERCENT'], 'ALL')
  };
}

function loadPersistedState(): PortalState {
  try {
    const raw = sessionStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) {
      return initialState;
    }

    const parsed = JSON.parse(raw) as Partial<PortalState>;
    const rowDrafts: Record<string, RateDraft> = {};
    const sourceDrafts = parsed.rowDrafts && typeof parsed.rowDrafts === 'object' ? parsed.rowDrafts : {};

    Object.entries(sourceDrafts).forEach(([rowKey, draft]) => {
      if (!rowKey.trim() || !draft || typeof draft !== 'object') {
        return;
      }
      rowDrafts[rowKey] = normalizeDraft(draft as Partial<RateDraft>, 5);
    });

    return {
      ...initialState,
      activeTab: normalizeTab(parsed.activeTab),
      selectedParty: String(parsed.selectedParty || ''),
      rateBasis: normalizeEnum(parsed.rateBasis, ['LATEST', 'OLD'], 'LATEST'),
      search: String(parsed.search || ''),
      selectedRowKey: String(parsed.selectedRowKey || ''),
      selectedSnapshotRef: String(parsed.selectedSnapshotRef || ''),
      lockNote: String(parsed.lockNote || ''),
      filters: normalizeFilters(parsed.filters),
      rowDrafts
    };
  } catch (error) {
    logError('portalStore.loadPersistedState', error);
    return initialState;
  }
}

function persistState(state: PortalState) {
  try {
    sessionStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    logError('portalStore.persistState', error);
  }
}

export function portalReducer(state: PortalState, action: PortalAction): PortalState {
  switch (action.type) {
    case 'set_tab':
      return { ...state, activeTab: action.value };
    case 'set_party':
      return {
        ...state,
        selectedParty: action.value,
        selectedSnapshotRef: '',
        activeTab: state.activeTab === 'editor' ? 'home' : state.activeTab
      };
    case 'set_basis':
      return { ...state, rateBasis: action.value };
    case 'set_search':
      return { ...state, search: action.value };
    case 'set_selected_row':
      return { ...state, selectedRowKey: action.value };
    case 'set_selected_snapshot':
      return { ...state, selectedSnapshotRef: action.value };
    case 'set_lock_note':
      return { ...state, lockNote: action.value };
    case 'set_filters':
      return {
        ...state,
        filters: normalizeFilters({ ...state.filters, ...action.patch })
      };
    case 'reset_filters':
      return { ...state, filters: defaultFilters };
    case 'patch_row': {
      const current = ensureDraft(state.rowDrafts, action.rowKey, action.defaultNetCd);
      return {
        ...state,
        rowDrafts: {
          ...state.rowDrafts,
          [action.rowKey]: normalizeDraft({ ...current, ...action.patch }, action.defaultNetCd)
        }
      };
    }
    case 'apply_snapshot_drafts': {
      const next = { ...state.rowDrafts };
      Object.entries(action.rowDrafts).forEach(([rowKey, patch]) => {
        next[rowKey] = normalizeDraft(
          {
            ...ensureDraft(next, rowKey, action.defaultNetCd),
            ...patch
          },
          action.defaultNetCd
        );
      });
      return { ...state, rowDrafts: next };
    }
    case 'clear_checked': {
      const field = action.selectionType === 'owner' ? 'ownerChecked' : 'finalActionChecked';
      const scoped = new Set(action.rowKeys);
      const next = { ...state.rowDrafts };

      Object.keys(next).forEach((rowKey) => {
        if (!scoped.has(rowKey)) {
          return;
        }
        next[rowKey] = {
          ...ensureDraft(next, rowKey, action.defaultNetCd),
          [field]: false
        };
      });

      return { ...state, rowDrafts: next };
    }
    case 'reset_row': {
      const next = { ...state.rowDrafts };
      next[action.rowKey] = getDefaultDraft(action.defaultNetCd);
      return { ...state, rowDrafts: next };
    }
    default:
      return state;
  }
}

interface PortalStoreContextValue {
  state: PortalState;
  dispatch: Dispatch<PortalAction>;
}

const PortalStoreContext = createContext<PortalStoreContextValue | null>(null);

export function PortalStoreProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(portalReducer, undefined, loadPersistedState);

  useEffect(() => {
    persistState(state);
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <PortalStoreContext.Provider value={value}>{children}</PortalStoreContext.Provider>;
}

export function usePortalStore() {
  const ctx = useContext(PortalStoreContext);
  if (!ctx) {
    throw new Error('usePortalStore must be used inside PortalStoreProvider.');
  }
  return ctx;
}
