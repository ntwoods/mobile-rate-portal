# Mobile Rate Portal

Mobile-first marketing rate portal built with React + TypeScript + Vite. This app reuses legacy backend APIs and preserves existing rate/business logic while delivering a dedicated mobile UX.

## Features
- Party selection with search and recent history.
- Product-card based rates home (no desktop-style grid).
- Touch-optimized product editor with live final rate calculation.
- Save Snapshot flow (owner approval action).
- Review + Lock flow (party-agreed action with timestamp/user feedback).
- Snapshots list with search/filter and summary metrics.
- Locked history/audit timeline and compare view.
- Session-resilient draft state.
- Toast feedback, loading states, empty/error states with retry.

## Stack
- Vite
- React 18
- TypeScript
- Context + reducer state
- CSS Modules + tokenized design system
- Vitest + Testing Library

## Local Setup
```bash
cd mobile-rate-portal
npm install
npm run dev
```

## Test And Build
```bash
npm test
npm run build
```

## Environment Variables
Tracked files: `.env` and `.env.example`.

- `VITE_API_BASE_URL`: Primary API base URL (Apps Script `/exec` endpoint).
- `VITE_API_BASE`: Backward-compatible API base fallback.
- `VITE_GOOGLE_CLIENT_ID`: Google Identity Services client ID.
- `VITE_APP_NAME`: App label shown in config.
- `VITE_APP_ENV`: Environment label (`development`, `staging`, `production`).
- `VITE_GITHUB_PAGES_BASE`: Preferred Vite base path for GH Pages (for example `/<repo>/`).
- `VITE_BASE`: Legacy fallback base path variable.

## Deployment (GitHub Pages)
- Root workflow: `.github/workflows/deploy.yml`
- Build target: `mobile-rate-portal/dist`
- Node version: 20
- Trigger: `push` to `main` and `workflow_dispatch`

## API Actions Used
- `health`
- `bootstrap`
- `getProducts`
- `getCurrentUserRole`
- `getPartySnapshots`
- `getSnapshotByRef`
- `getPartyLatestHistory`
- `saveOwnerApproval`
- `saveFinalAction`
