import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// Reads the JWT from an httpOnly cookie first (browser flow), falling back to
// an Authorization: Bearer header (useful for API testing / Postman).
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[env.cookieName];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const token = cookieToken || bearerToken;

  if (!token) return next(ApiError.unauthorized('You must be logged in to do this.'));

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(ApiError.unauthorized('Your session is invalid or has expired.'));
  }
}

// Optional auth: attaches req.user if a valid token is present, but never rejects.
// Used on read endpoints where behavior can differ slightly for logged-in users.
export function attachUserIfPresent(req: Request, _res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[env.cookieName];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const token = cookieToken || bearerToken;
  if (token) {
    try { req.user = verifyToken(token); } catch { /* ignore invalid token on optional routes */ }
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'ADMIN') return next(ApiError.forbidden('Admin access required.'));
  next();
}
