export interface ApiEnvelope<T> {
  ok: boolean;
  message: string;
  data: T | null;
  errors: Array<Record<string, unknown>>;
}

export class ApiError extends Error {
  status: number;
  code: string;
  errors: Array<Record<string, unknown>>;

  constructor(message: string, status = 0, code = 'API_ERROR', errors: Array<Record<string, unknown>> = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}
