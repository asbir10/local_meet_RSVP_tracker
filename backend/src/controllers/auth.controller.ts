import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { loginSchema } from '../validators/auth.validators';
import { login, getCurrentUser } from '../services/auth.service';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw ApiError.badRequest('Email and password are required.', 'VALIDATION_ERROR');

  const { token, user } = await login(parsed.data.email, parsed.data.password);

  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({ success: true, data: { user, token } });
});

export const logoutHandler = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie(env.cookieName);
  res.status(200).json({ success: true, data: { message: 'Logged out.' } });
});

export const meHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await getCurrentUser(req.user.userId);
  res.status(200).json({ success: true, data: user });
});
