import type { ApiErrorResponse } from '../types/index';

export class ApiErrorClass extends Error {
  constructor(
    public code: string,
    public message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }

  toJSON(): ApiErrorResponse['error'] {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
    };
  }
}

export function normalizeError(err: unknown): ApiErrorResponse['error'] {
  if (err instanceof ApiErrorClass) {
    return err.toJSON();
  }

  if (err instanceof Error) {
    return {
      code: 'INTERNAL_ERROR',
      message: err.message,
    };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  };
}
