import { NextFunction, Request, Response } from 'express';
import { SESSION_COOKIE_NAME, getClearCookieOptions } from '../config/cookies';
import { prisma } from '../lib/prisma';
import { sha256Hex } from '../utils/crypto';

/**
 * Validates the server-side session cookie against PostgreSQL on every protected request.
 * Never trusts client-supplied user IDs or stateless tokens.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;

    if (!rawToken || typeof rawToken !== 'string') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const tokenHash = sha256Hex(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (!session) {
      res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
      res.status(401).json({ error: 'Invalid or revoked session' });
      return;
    }

    if (session.expiresAt <= new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
      res.status(401).json({ error: 'Session expired' });
      return;
    }

    req.user = session.user;
    req.sessionId = session.id;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts access to users with the ADMIN role. Must run after requireAuth.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (req.user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }

  next();
}
