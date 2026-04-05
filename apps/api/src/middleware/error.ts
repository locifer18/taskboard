import { Response, NextFunction } from 'express';
import { ApiErrorClass, normalizeError } from '@taskboard/core';
import type { Request } from 'express';

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ApiErrorClass) {
    return res.status(getStatusCode(err.code)).json({ error: err.toJSON() });
  }

  const normalized = normalizeError(err);
  res.status(500).json({ error: normalized });
}

function getStatusCode(code: string): number {
  const statusMap: Record<string, number> = {
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    VALIDATION_ERROR: 400,
    EMAIL_TAKEN: 400,
    INVALID_CREDENTIALS: 401,
  };

  return statusMap[code] || 500;
}
