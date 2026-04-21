import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APP_CONFIG } from '../services/config';
import type { AuthStatus, AuthUser } from '../types/auth';
import { logError } from '../utils/logger';

const STORAGE_KEY = 'mobile.portal.auth.v1';
const GOOGLE_GSI_SCRIPT = 'https://accounts.google.com/gsi/client';

interface GoogleCredentialResponse {
  credential?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
          prompt: () => void;
          disableAutoSelect: () => void;
          revoke?: (email: string, done: () => void) => void;
        };
      };
    };
  }
}

function parseBase64Url(input: string): string {
  const safe = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = safe + '='.repeat((4 - (safe.length % 4)) % 4);
  return atob(padded);
}

function decodeJwtPayload(idToken: string): Record<string, unknown> | null {
  const parts = idToken.split('.');
  if (parts.length < 2) {
    return null;
  }
  try {
    return JSON.parse(parseBase64Url(parts[1]));
  } catch {
    return null;
  }
}

function mapCredentialToUser(response: GoogleCredentialResponse): AuthUser {
  const idToken = response.credential || '';
  const claims = decodeJwtPayload(idToken) || {};
  return {
    idToken,
    email: String(claims.email || ''),
    name: String(claims.name || ''),
    picture: String(claims.picture || ''),
    expiresAtMs: claims.exp ? Number(claims.exp) * 1000 : 0
  };
}

function readStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed.expiresAtMs && parsed.expiresAtMs < Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch (error) {
    logError('useAuth.readStoredUser', error);
    return null;
  }
}

function writeStoredUser(user: AuthUser | null): void {
  try {
    if (!user) {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch (error) {
    logError('useAuth.writeStoredUser', error);
  }
}

async function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) {
    return;
  }

  const existing = document.querySelector<HTMLScriptElement>('script[data-mobile-gsi="1"]');
  if (existing) {
    await new Promise<void>((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_GSI_SCRIPT;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-mobile-gsi', '1');
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

export function useAuth() {
  const initialUserRef = useRef<AuthUser | null>(readStoredUser());
  const [status, setStatus] = useState<AuthStatus>(initialUserRef.current?.email ? 'signed_in' : 'idle');
  const [user, setUser] = useState<AuthUser | null>(initialUserRef.current);
  const [error, setError] = useState('');

  const signInHostRef = useRef<HTMLElement | null>(null);

  const renderButton = useCallback(() => {
    if (!signInHostRef.current || !window.google?.accounts?.id || user?.email) {
      return;
    }
    signInHostRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(signInHostRef.current, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
      width: 240
    });
  }, [user?.email]);

  const initialize = useCallback(async () => {
    if (!APP_CONFIG.googleClientId) {
      setStatus('unavailable');
      setError('Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).');
      return;
    }

    setStatus((prev) => (prev === 'signed_in' ? 'signed_in' : 'loading'));
    setError('');

    try {
      await loadGoogleScript();
      const googleId = window.google?.accounts?.id;
      if (!googleId) {
        throw new Error('Google Identity API is unavailable.');
      }

      googleId.initialize({
        client_id: APP_CONFIG.googleClientId,
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: (response: GoogleCredentialResponse) => {
          const nextUser = mapCredentialToUser(response);
          if (!nextUser.email) {
            setError('Google response did not include email.');
            return;
          }
          setUser(nextUser);
          writeStoredUser(nextUser);
          setStatus('signed_in');
        }
      });

      renderButton();
      setStatus((prev) => (prev === 'signed_in' ? 'signed_in' : 'ready'));
    } catch (err) {
      setStatus((prev) => (prev === 'signed_in' ? 'signed_in' : 'error'));
      setError((err as Error)?.message || 'Google Sign-In unavailable.');
      logError('useAuth.initialize', err);
    }
  }, [renderButton]);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const setSignInHost = useCallback((element: HTMLElement | null) => {
    signInHostRef.current = element;
    renderButton();
  }, [renderButton]);

  const signIn = useCallback(() => {
    window.google?.accounts?.id?.prompt();
  }, []);

  const signOut = useCallback(() => {
    const email = user?.email || '';
    try {
      window.google?.accounts?.id?.disableAutoSelect();
      if (email && window.google?.accounts?.id?.revoke) {
        window.google.accounts.id.revoke(email, () => {});
      }
    } catch (err) {
      logError('useAuth.signOut', err);
    }
    setUser(null);
    writeStoredUser(null);
    setStatus('ready');
    renderButton();
  }, [renderButton, user?.email]);

  return useMemo(() => ({
    status,
    user,
    error,
    isAuthenticated: Boolean(user?.email),
    setSignInHost,
    signIn,
    signOut,
    reload: initialize
  }), [status, user, error, setSignInHost, signIn, signOut, initialize]);
}
