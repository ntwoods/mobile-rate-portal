import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import { PortalStoreProvider } from './store/portalStore';
import './styles/tokens.css';
import './styles/global.css';
import './styles/layout.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <PortalStoreProvider>
      <App />
    </PortalStoreProvider>
  </React.StrictMode>
);
