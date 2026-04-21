import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ActionBar,
  AppShell,
  BottomNav,
  BottomSheet,
  PartyPickerSheet,
  SkeletonList,
  StickyFooter,
  Toast,
  TopBar
} from '../components';
import { usePortalStore } from '../store/portalStore';
import { useBootstrapData } from '../hooks/useBootstrapData';
import { useProducts } from '../hooks/useProducts';
import { usePartyHistory } from '../hooks/usePartyHistory';
import { useAuth } from '../hooks/useAuth';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useRecentParties } from '../hooks/useRecentParties';
import { useUserRole } from '../hooks/useUserRole';
import { buildRateRows } from '../features/rates/buildRateRows';
import { ConditionSheet } from '../sheets/ConditionSheet';
import { buildFinalActionPayload, buildOwnerApprovalPayload } from '../utils/payloadBuilders';
import { saveFinalAction, saveOwnerApproval } from '../services/portalApi';
import type { CalcSettings } from '../utils/calc';
import type { RateDraft, RateFilters, RateViewRow } from '../types/rate';
import { logError, logInfo } from '../utils/logger';
import styles from './App.module.css';

const RatesHomeScreen = lazy(async () => {
  const module = await import('../screens/RatesHomeScreen');
  return { default: module.RatesHomeScreen };
});
const ProductRateEditorScreen = lazy(async () => {
  const module = await import('../screens/ProductRateEditorScreen');
  return { default: module.ProductRateEditorScreen };
});
const ReviewLockScreen = lazy(async () => {
  const module = await import('../screens/ReviewLockScreen');
  return { default: module.ReviewLockScreen };
});
const SnapshotsScreen = lazy(async () => {
  const module = await import('../screens/SnapshotsScreen');
  return { default: module.SnapshotsScreen };
});
const HistoryCompareScreen = lazy(async () => {
  const module = await import('../screens/HistoryCompareScreen');
  return { default: module.HistoryCompareScreen };
});
const ProfileScreen = lazy(async () => {
  const module = await import('../screens/ProfileScreen');
  return { default: module.ProfileScreen };
});

interface LockResult {
  refKey: string;
  timestamp: string;
  userEmail: string;
}

interface ToastState {
  open: boolean;
  type: 'success' | 'error' | 'info';
  message: string;
}

function filterRows(rows: RateViewRow[], filters: RateFilters): RateViewRow[] {
  return rows.filter((row) => {
    if (filters.lockStatus === 'LOCKED' && !row.locked) {
      return false;
    }
    if (filters.lockStatus === 'UNLOCKED' && row.locked) {
      return false;
    }
    if (filters.category !== 'ALL' && row.category !== filters.category) {
      return false;
    }
    if (filters.freightMode !== 'ALL' && row.draft.freightMode !== filters.freightMode) {
      return false;
    }
    if (filters.cdMode !== 'ALL' && row.draft.cdMode !== filters.cdMode) {
      return false;
    }
    return true;
  });
}

export function App() {
  const { state, dispatch } = usePortalStore();

  const bootstrap = useBootstrapData();
  const debouncedSearch = useDebouncedValue(state.search, 260);
  const products = useProducts(debouncedSearch);
  const history = usePartyHistory(state.selectedParty, state.selectedSnapshotRef);
  const auth = useAuth();
  const userRole = useUserRole(auth.user?.email || '');
  const recentParties = useRecentParties();

  const [partyPickerOpen, setPartyPickerOpen] = useState(false);
  const [partySearch, setPartySearch] = useState('');
  const [conditionSheet, setConditionSheet] = useState<'gst' | 'freight' | 'cd' | ''>('');
  const [lockSheetOpen, setLockSheetOpen] = useState(false);
  const [savingOwner, setSavingOwner] = useState(false);
  const [savingFinal, setSavingFinal] = useState(false);
  const [lastLockResult, setLastLockResult] = useState<LockResult | null>(null);
  const [toast, setToast] = useState<ToastState>({ open: false, type: 'info', message: '' });

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ open: true, type, message });
  };

  useEffect(() => {
    if (!state.selectedParty && bootstrap.parties.length > 0) {
      const fallback = bootstrap.parties[0].partyName;
      dispatch({ type: 'set_party', value: fallback });
      recentParties.pushRecentParty(fallback);
    }
  }, [state.selectedParty, bootstrap.parties, dispatch, recentParties]);

  const settings = bootstrap.settings as CalcSettings;
  const snapshotMap = state.selectedSnapshotRef ? history.snapshotByRowKey : {};

  const rows = useMemo(
    () =>
      buildRateRows({
        products: products.products,
        rowDrafts: state.rowDrafts,
        snapshotByRowKey: snapshotMap,
        latestHistoryByRowKey: history.latestHistoryByRowKey,
        settings,
        rateBasis: state.rateBasis
      }),
    [
      products.products,
      snapshotMap,
      history.latestHistoryByRowKey,
      settings,
      state.rateBasis,
      state.rowDrafts
    ]
  );

  const filteredRows = useMemo(() => filterRows(rows, state.filters), [rows, state.filters]);
  const homeRows = state.selectedParty ? filteredRows : [];

  useEffect(() => {
    if (!state.selectedSnapshotRef) {
      return;
    }

    const rowDrafts: Record<string, Partial<RateDraft>> = {};
    Object.values(history.snapshotByRowKey).forEach((item) => {
      rowDrafts[item.rowKey] = {
        specialDiscPctInput: String(item.specialDiscPct),
        gstMode: item.gstMode,
        freightMode: item.freightMode,
        cdMode: item.cdMode,
        cdPercentInput: String(item.cdPercent),
        ownerChecked: item.ownerChecked,
        finalActionChecked: item.finalActionChecked
      };
    });

    dispatch({
      type: 'apply_snapshot_drafts',
      rowDrafts,
      defaultNetCd: Number(settings.DEFAULT_NET_CD_PERCENT ?? 5)
    });
  }, [dispatch, history.snapshotByRowKey, settings.DEFAULT_NET_CD_PERCENT, state.selectedSnapshotRef]);

  const selectedRow = rows.find((row) => row.rowKey === state.selectedRowKey) || null;
  const ownerRows = rows.filter((row) => row.draft.ownerChecked);
  const finalRows = rows.filter((row) => row.draft.finalActionChecked);

  const categoryOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.category))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  const defaultNetCd = Number(settings.DEFAULT_NET_CD_PERCENT ?? 5);

  const updateRow = (rowKey: string, patch: Partial<RateDraft>) => {
    dispatch({
      type: 'patch_row',
      rowKey,
      patch,
      defaultNetCd
    });
  };

  const requireSignIn = () => {
    if (auth.isAuthenticated) {
      return true;
    }
    showToast('info', 'Sign in with Google first to save or lock rates.');
    dispatch({ type: 'set_tab', value: 'profile' });
    return false;
  };

  const saveOwner = async () => {
    if (!state.selectedParty) {
      showToast('error', 'Select a party before saving snapshot.');
      return;
    }
    if (ownerRows.length === 0) {
      showToast('error', 'Select at least one row as Save Snapshot.');
      return;
    }
    if (!requireSignIn()) {
      return;
    }

    setSavingOwner(true);

    try {
      const payload = buildOwnerApprovalPayload({
        partyName: state.selectedParty,
        userEmail: auth.user?.email || '',
        notes: '',
        sourceMode: state.selectedSnapshotRef ? 'SNAPSHOT' : 'FRESH',
        selectedRows: ownerRows
      });
      const response = await saveOwnerApproval(payload);
      showToast('success', `Snapshot saved. Ref: ${String(response.refKey || '-')}`);
      logInfo('saveOwner', 'snapshot_saved', {
        party: state.selectedParty,
        itemCount: ownerRows.length,
        refKey: response.refKey
      });
      dispatch({
        type: 'clear_checked',
        selectionType: 'owner',
        rowKeys: ownerRows.map((row) => row.rowKey),
        defaultNetCd
      });
      history.reloadHistory();
    } catch (err) {
      showToast('error', (err as Error)?.message || 'Snapshot save failed.');
      logError('saveOwner', err, { party: state.selectedParty });
    } finally {
      setSavingOwner(false);
    }
  };

  const saveFinal = async () => {
    if (!state.selectedParty) {
      showToast('error', 'Select a party before lock.');
      return;
    }
    if (finalRows.length === 0) {
      showToast('error', 'Select at least one row as Party Agreed before lock.');
      return;
    }
    if (!requireSignIn()) {
      return;
    }

    setSavingFinal(true);

    try {
      const payload = buildFinalActionPayload({
        partyName: state.selectedParty,
        userEmail: auth.user?.email || '',
        notes: state.lockNote,
        sourceMode: state.selectedSnapshotRef ? 'SNAPSHOT' : 'FRESH',
        actionTag: 'PARTY_AGREED',
        selectedRows: finalRows
      });

      const response = await saveFinalAction(payload);
      const lockResult: LockResult = {
        refKey: String(response.refKey || '-'),
        timestamp: new Date().toISOString(),
        userEmail: auth.user?.email || '-'
      };
      setLastLockResult(lockResult);
      showToast('success', `Party-agreed lock saved. Ref: ${lockResult.refKey}`);
      dispatch({ type: 'set_lock_note', value: '' });
      dispatch({
        type: 'clear_checked',
        selectionType: 'final',
        rowKeys: finalRows.map((row) => row.rowKey),
        defaultNetCd
      });
      setLockSheetOpen(false);
      history.reloadHistory();
      history.reloadSnapshot();
    } catch (err) {
      showToast('error', (err as Error)?.message || 'Final lock save failed.');
      logError('saveFinal', err, { party: state.selectedParty });
    } finally {
      setSavingFinal(false);
    }
  };

  const partyNames = useMemo(
    () => bootstrap.parties.map((party) => party.partyName),
    [bootstrap.parties]
  );

  const renderScreen = () => {
    if (state.activeTab === 'home') {
      return (
        <RatesHomeScreen
          selectedParty={state.selectedParty}
          onOpenPartyPicker={() => setPartyPickerOpen(true)}
          rateBasis={state.rateBasis}
          onRateBasisChange={(value) => dispatch({ type: 'set_basis', value })}
          search={state.search}
          onSearchChange={(value) => dispatch({ type: 'set_search', value })}
          filters={state.filters}
          categoryOptions={categoryOptions}
          onFiltersChange={(patch) => dispatch({ type: 'set_filters', patch })}
          onResetFilters={() => dispatch({ type: 'reset_filters' })}
          rows={homeRows}
          loading={bootstrap.loading || products.loading}
          error={bootstrap.error || products.error}
          onRetry={() => {
            bootstrap.reload();
            products.reload();
          }}
          onEditRow={(rowKey) => {
            dispatch({ type: 'set_selected_row', value: rowKey });
            dispatch({ type: 'set_tab', value: 'editor' });
          }}
          onToggleOwner={(rowKey, checked) => updateRow(rowKey, { ownerChecked: checked })}
          onToggleFinal={(rowKey, checked) => updateRow(rowKey, { finalActionChecked: checked })}
        />
      );
    }

    if (state.activeTab === 'editor') {
      return (
        <ProductRateEditorScreen
          row={selectedRow}
          defaultNetCd={defaultNetCd}
          onBackHome={() => dispatch({ type: 'set_tab', value: 'home' })}
          onOpenSheet={(type) => setConditionSheet(type)}
          onSpecialDiscChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { specialDiscPctInput: value })}
          onCdPercentChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { cdPercentInput: value })}
          onGstQuickChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { gstMode: value })}
          onFreightQuickChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { freightMode: value })}
          onCdQuickChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { cdMode: value })}
          onOtherChargesModeChange={(value) => selectedRow && updateRow(selectedRow.rowKey, { otherChargesMode: value })}
          onResetRow={() => selectedRow && dispatch({ type: 'reset_row', rowKey: selectedRow.rowKey, defaultNetCd })}
        />
      );
    }

    if (state.activeTab === 'review') {
      return (
        <ReviewLockScreen
          selectedParty={state.selectedParty}
          rows={finalRows}
          saving={savingFinal}
          note={state.lockNote}
          onNoteChange={(value) => dispatch({ type: 'set_lock_note', value })}
          onOpenLockSheet={() => setLockSheetOpen(true)}
          lastLockResult={lastLockResult}
        />
      );
    }

    if (state.activeTab === 'snapshots') {
      return (
        <SnapshotsScreen
          selectedParty={state.selectedParty}
          snapshots={history.snapshots}
          selectedSnapshotRef={state.selectedSnapshotRef}
          summaryByRef={history.snapshotSummaryByRef}
          onSelectSnapshot={(refKey) => {
            dispatch({ type: 'set_selected_snapshot', value: refKey });
            dispatch({ type: 'set_tab', value: 'home' });
          }}
          loading={history.loadingHistory}
          error={history.historyError || history.snapshotError}
          onRetry={() => {
            history.reloadHistory();
            history.reloadSnapshot();
          }}
        />
      );
    }

    if (state.activeTab === 'history') {
      return (
        <HistoryCompareScreen
          selectedSnapshotRef={state.selectedSnapshotRef}
          snapshotRefs={history.snapshots}
          onSelectSnapshot={(refKey) => dispatch({ type: 'set_selected_snapshot', value: refKey })}
          historyRows={history.latestHistory}
          currentRows={rows}
          snapshotItemsByRowKey={history.snapshotByRowKey}
          error={history.historyError || history.snapshotError}
          onRetry={() => {
            history.reloadHistory();
            history.reloadSnapshot();
          }}
        />
      );
    }

    return (
      <ProfileScreen
        auth={auth}
        role={userRole}
        roleLoading={userRole.loading}
        roleError={userRole.error}
      />
    );
  };

  const selectedDraft = selectedRow?.draft;

  return (
    <>
      <AppShell
        topBar={(
          <TopBar
            title="Marketing Rate Portal"
            subtitle={state.selectedParty ? `Party: ${state.selectedParty}` : 'Choose party to start'}
            rightSlot={(
              <button
                type="button"
                className={styles.topActionBtn}
                onClick={() => setPartyPickerOpen(true)}
              >
                Parties
              </button>
            )}
          />
        )}
        bottomNav={<BottomNav active={state.activeTab} onChange={(tab) => dispatch({ type: 'set_tab', value: tab })} />}
        stickyFooter={state.activeTab === 'home' ? (
          <StickyFooter>
            <div className={styles.footerMeta}>
              <span><strong>{ownerRows.length}</strong> snapshot rows</span>
              <span><strong>{finalRows.length}</strong> lock rows</span>
            </div>
            <ActionBar
              left={(
                <button type="button" className={styles.secondaryBtn} onClick={saveOwner} disabled={savingOwner}>
                  {savingOwner ? 'Saving...' : 'Save Snapshot'}
                </button>
              )}
              right={(
                <button type="button" className={styles.primaryBtn} onClick={() => dispatch({ type: 'set_tab', value: 'review' })}>
                  Review + Lock
                </button>
              )}
            />
          </StickyFooter>
        ) : null}
      >
        <Suspense fallback={<SkeletonList count={3} />}>
          {renderScreen()}
        </Suspense>
      </AppShell>

      <BottomSheet
        open={partyPickerOpen}
        title="Select Party"
        onClose={() => setPartyPickerOpen(false)}
      >
        <PartyPickerSheet
          selectedParty={state.selectedParty}
          parties={partyNames}
          recentParties={recentParties.recentParties}
          search={partySearch}
          onSearchChange={setPartySearch}
          onClearRecent={recentParties.clearRecentParties}
          onSelectParty={(partyName) => {
            dispatch({ type: 'set_party', value: partyName });
            recentParties.pushRecentParty(partyName);
            setPartyPickerOpen(false);
            setPartySearch('');
          }}
        />
      </BottomSheet>

      <BottomSheet
        open={Boolean(conditionSheet) && Boolean(selectedRow)}
        title={conditionSheet ? `Select ${conditionSheet.toUpperCase()} Condition` : ''}
        onClose={() => setConditionSheet('')}
      >
        {conditionSheet === 'gst' && selectedRow && selectedDraft ? (
          <ConditionSheet
            title="GST Mode"
            selected={selectedDraft.gstMode}
            onSelect={(value) => {
              updateRow(selectedRow.rowKey, { gstMode: value as RateDraft['gstMode'] });
              setConditionSheet('');
            }}
            options={[
              { value: 'EXTRA', label: 'EXTRA' },
              { value: 'PAID', label: 'PAID' }
            ]}
          />
        ) : null}

        {conditionSheet === 'freight' && selectedRow && selectedDraft ? (
          <ConditionSheet
            title="Freight Mode"
            selected={selectedDraft.freightMode}
            onSelect={(value) => {
              updateRow(selectedRow.rowKey, { freightMode: value as RateDraft['freightMode'] });
              setConditionSheet('');
            }}
            options={[
              { value: 'FOR', label: 'FOR' },
              { value: 'EXTRA', label: 'EXTRA' },
              { value: 'HALF_HALF', label: 'HALF / HALF' }
            ]}
          />
        ) : null}

        {conditionSheet === 'cd' && selectedRow && selectedDraft ? (
          <ConditionSheet
            title="CD Mode"
            selected={selectedDraft.cdMode}
            onSelect={(value) => {
              updateRow(selectedRow.rowKey, { cdMode: value as RateDraft['cdMode'] });
              setConditionSheet('');
            }}
            options={[
              { value: 'NET_RATES', label: 'NET_RATES' },
              { value: 'PERCENT', label: 'PERCENT' }
            ]}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet
        open={lockSheetOpen}
        title="Confirm Party-Agreed Lock"
        onClose={() => setLockSheetOpen(false)}
      >
        <div className={styles.lockSheetBody}>
          <p>
            This will lock {finalRows.length} item(s) for party {state.selectedParty || '-'}.
          </p>
          <p>Note: {state.lockNote || 'No note provided'}</p>
          <button type="button" className={styles.dangerBtn} onClick={saveFinal} disabled={savingFinal}>
            {savingFinal ? 'Locking...' : 'Confirm And Lock'}
          </button>
        </div>
      </BottomSheet>

      <Toast
        open={toast.open}
        type={toast.type}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
