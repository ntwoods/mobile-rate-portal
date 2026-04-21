export const APP_CONFIG = {
  appName: String(import.meta.env.VITE_APP_NAME || 'Marketing Rate Portal (Mobile)').trim(),
  appVersion: 'phase-3-production-ready',
  appEnv: String(import.meta.env.VITE_APP_ENV || 'development').trim(),
  apiBase: String(import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || '').trim(),
  googleClientId: String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  basePath: String(import.meta.env.VITE_GITHUB_PAGES_BASE || import.meta.env.VITE_BASE || '/').trim() || '/',
  requestTimeoutMs: 20000
};

export const API_ACTIONS = {
  HEALTH: 'health',
  BOOTSTRAP: 'bootstrap',
  GET_PARTIES: 'getParties',
  GET_PRODUCTS: 'getProducts',
  GET_CURRENT_USER_ROLE: 'getCurrentUserRole',
  GET_PARTY_SNAPSHOTS: 'getPartySnapshots',
  GET_SNAPSHOT_BY_REF: 'getSnapshotByRef',
  GET_PARTY_LATEST_HISTORY: 'getPartyLatestHistory',
  SAVE_OWNER_APPROVAL: 'saveOwnerApproval',
  SAVE_FINAL_ACTION: 'saveFinalAction'
} as const;

export type ApiAction = (typeof API_ACTIONS)[keyof typeof API_ACTIONS];
