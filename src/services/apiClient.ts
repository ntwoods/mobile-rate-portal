import { APP_CONFIG } from './config';
import type { ApiEnvelope } from '../types/api';
import { ApiError } from '../types/api';
import { logError } from '../utils/logger';

function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }
    search.set(key, String(value));
  });
  return search.toString();
}

function parseEnvelope<T>(raw: unknown, fallbackMessage: string): ApiEnvelope<T> {
  if (!raw || typeof raw !== 'object') {
    return {
      ok: false,
      message: fallbackMessage,
      data: null,
      errors: []
    };
  }

  const payload = raw as Partial<ApiEnvelope<T>>;
  return {
    ok: Boolean(payload.ok),
    message: String(payload.message || fallbackMessage),
    data: (payload.data ?? null) as T | null,
    errors: Array.isArray(payload.errors) ? payload.errors : []
  };
}

async function request<T>(method: 'GET' | 'POST', action: string, query: Record<string, unknown> = {}, body?: unknown): Promise<ApiEnvelope<T>> {
  if (!APP_CONFIG.apiBase) {
    throw new ApiError('Missing VITE_API_BASE_URL (or VITE_API_BASE) in environment.', 0, 'MISSING_API_BASE');
  }

  const queryString = toQueryString({ action, ...query });
  const url = queryString ? `${APP_CONFIG.apiBase}?${queryString}` : APP_CONFIG.apiBase;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: method === 'POST' ? { 'Content-Type': 'text/plain;charset=utf-8' } : undefined,
      body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
      signal: controller.signal
    });

    const rawText = await response.text();
    let parsed: unknown = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = null;
    }

    const envelope = parseEnvelope<T>(parsed, response.ok ? 'Request completed.' : `Request failed with status ${response.status}.`);
    if (!response.ok || !envelope.ok) {
      logError('apiClient.request.failed', envelope.message, { method, action, status: response.status });
      throw new ApiError(
        envelope.message || 'Request failed.',
        response.status,
        'API_REQUEST_FAILED',
        envelope.errors
      );
    }

    return envelope;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') {
      logError('apiClient.request.timeout', error, { method, action });
      throw new ApiError('Request timed out. Please retry.', 0, 'REQUEST_TIMEOUT');
    }
    if (error instanceof ApiError) {
      throw error;
    }
    logError('apiClient.request.network', error, { method, action });
    throw new ApiError((error as Error)?.message || 'Network request failed.', 0, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeout);
  }
}

export const apiClient = {
  get<T>(action: string, query?: Record<string, unknown>) {
    return request<T>('GET', action, query);
  },
  post<T>(action: string, body?: unknown, query?: Record<string, unknown>) {
    return request<T>('POST', action, query, body);
  }
};
