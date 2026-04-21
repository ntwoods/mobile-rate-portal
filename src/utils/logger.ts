export function logInfo(scope: string, message: string, context?: Record<string, unknown>) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(`[mobile-rate-portal:${scope}] ${message}`, context || {});
  }
}

export function logError(scope: string, error: unknown, context?: Record<string, unknown>) {
  // eslint-disable-next-line no-console
  console.error(`[mobile-rate-portal:${scope}]`, error, context || {});
}
