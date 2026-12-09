import { NextFunction, Request, Response } from 'express';
import { CSRF_COOKIE_NAME, getSessionCookieOptions } from '../config/cookies';
import { env } from '../config/env';
import { generateOpaqueToken, hmacSha256Hex, timingSafeEqualStr } from '../utils/crypto';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Issues or reuses the HttpOnly CSRF secret cookie and returns a signed CSRF token.
 */
export function issueCsrfToken(req: Request, res: Response): string {
  let cookieSecret = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;

  if (!cookieSecret || !/^[a-f0-9]{64}$/.test(cookieSecret)) {
    cookieSecret = generateOpaqueToken(32);
    res.cookie(CSRF_COOKIE_NAME, cookieSecret, getSessionCookieOptions());
  }

  const nonce = generateOpaqueToken(16);
  const signature = hmacSha256Hex(env.CSRF_SECRET, `${cookieSecret}:${nonce}`);
  return `${nonce}.${signature}`;
}

/**
 * Validates signed double-submit CSRF token and allowed Origin on state-changing requests.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  // Enforce Origin check when browser provides Origin header
  const origin = req.header('origin');
  if (origin) {
    const allowedOrigins = env.FRONTEND_ORIGIN.split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    if (!allowedOrigins.includes(origin)) {
      res.status(403).json({ error: 'CSRF validation failed: disallowed origin' });
      return;
    }
  }

  const cookieSecret = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.header('x-csrf-token');

  if (!cookieSecret || !headerToken) {
    res.status(403).json({ error: 'CSRF validation failed: missing CSRF token' });
    return;
  }

  const parts = headerToken.split('.');
  if (parts.length !== 2) {
    res.status(403).json({ error: 'CSRF validation failed: malformed CSRF token' });
    return;
  }

  const [nonce, signature] = parts;
  if (!nonce || !signature) {
    res.status(403).json({ error: 'CSRF validation failed: invalid CSRF token' });
    return;
  }

  const expectedSignature = hmacSha256Hex(env.CSRF_SECRET, `${cookieSecret}:${nonce}`);
  if (!timingSafeEqualStr(signature, expectedSignature)) {
    res.status(403).json({ error: 'CSRF validation failed: token mismatch' });
    return;
  }

  next();
}
