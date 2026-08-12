import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } });
}

// Centralized error handler. Never leaks stack traces or raw DB errors to the client.
export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
  }

  // MySQL duplicate-entry / FK violations -> useful 4xx instead of a raw 500.
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'This record already exists.' } });
  }
  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ success: false, error: { code: 'INVALID_REFERENCE', message: 'A referenced record does not exist.' } });
  }

  if (env.nodeEnv !== 'production') {
    console.error(err);
  }

  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  });
}
