import { CookieOptions } from 'express';
import { env } from '../config/env';

export const SESSION_COOKIE_NAME = 'tv_session';
export const CSRF_COOKIE_NAME = 'tv_csrf';

export function getSessionCookieOptions(maxAgeMs?: number): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    // Cross-origin SPA (Vercel -> Render) requires SameSite=None over HTTPS
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs ?? env.SESSION_TTL_HOURS * 60 * 60 * 1000,
  };
}

export function getClearCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}
