import bcrypt from 'bcrypt';
import { NextFunction, Request, Response } from 'express';
import {
  SESSION_COOKIE_NAME,
  getClearCookieOptions,
  getSessionCookieOptions,
} from '../config/cookies';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { issueCsrfToken } from '../middleware/csrf';
import { appendAuditLog } from '../services/audit.service';
import { generateOpaqueToken, sha256Hex } from '../utils/crypto';
import { loginSchema, registerSchema } from '../validators/auth.validators';

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 10 : 12;
// Used to equalize timing when a login email does not exist
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V5uR6q5P0k4h6s0rC2kV9v0G6fH1W2';

function getSessionExpiryDate(): Date {
  return new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);
}

export function getCsrfTokenHandler(req: Request, res: Response): void {
  const csrfToken = issueCsrfToken(req, res);
  res.status(200).json({ csrfToken });
}

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const rawSessionToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawSessionToken);
    const expiresAt = getSessionExpiryDate();

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: 'USER', // Explicitly enforced: never trust role from client input
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      await tx.session.create({
        data: {
          tokenHash,
          userId: createdUser.id,
          expiresAt,
          userAgent: req.header('user-agent')?.slice(0, 512) ?? null,
          ipAddress: req.ip?.slice(0, 64) ?? null,
        },
      });

      await appendAuditLog(tx, {
        actorId: createdUser.id,
        action: 'REGISTER',
        metadata: {
          email: createdUser.email,
          role: createdUser.role,
        },
      });

      return createdUser;
    });

    res.cookie(SESSION_COOKIE_NAME, rawSessionToken, getSessionCookieOptions());
    const csrfToken = issueCsrfToken(req, res);

    res.status(201).json({ user, csrfToken });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, password } = parsed.data;

    const userRecord = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        createdAt: true,
      },
    });

    if (!userRecord) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const passwordValid = await bcrypt.compare(password, userRecord.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const rawSessionToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawSessionToken);
    const expiresAt = getSessionExpiryDate();

    await prisma.$transaction(async (tx) => {
      await tx.session.create({
        data: {
          tokenHash,
          userId: userRecord.id,
          expiresAt,
          userAgent: req.header('user-agent')?.slice(0, 512) ?? null,
          ipAddress: req.ip?.slice(0, 64) ?? null,
        },
      });

      await appendAuditLog(tx, {
        actorId: userRecord.id,
        action: 'LOGIN',
        metadata: {
          email: userRecord.email,
        },
      });
    });

    res.cookie(SESSION_COOKIE_NAME, rawSessionToken, getSessionCookieOptions());
    const csrfToken = issueCsrfToken(req, res);

    res.status(200).json({
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        role: userRecord.role,
        createdAt: userRecord.createdAt,
      },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (req.user && req.sessionId) {
      const actorId = req.user.id;
      const sessionId = req.sessionId;
      const email = req.user.email;

      await prisma.$transaction(async (tx) => {
        await tx.session.deleteMany({
          where: { id: sessionId },
        });

        await appendAuditLog(tx, {
          actorId,
          action: 'LOGOUT',
          metadata: { email },
        });
      });
    }

    res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export function meHandler(req: Request, res: Response): void {
  const csrfToken = issueCsrfToken(req, res);
  res.status(200).json({
    user: req.user,
    csrfToken,
  });
}
