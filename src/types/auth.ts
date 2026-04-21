export interface AuthUser {
  idToken: string;
  email: string;
  name: string;
  picture: string;
  expiresAtMs: number;
}

export type AuthStatus = 'idle' | 'loading' | 'ready' | 'signed_in' | 'unavailable' | 'error';
