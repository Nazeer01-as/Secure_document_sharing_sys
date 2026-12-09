import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { verifyAuditChain } from '../services/audit.service';
import { auditQuerySchema } from '../validators/audit.validators';
import { uuidParamSchema } from '../validators/document.validators';

interface AuditRowWithRelations {
  id: string;
  sequenceNum: bigint;
  actorId: string;
  action: string;
  documentId: string | null;
  metadata: Prisma.JsonValue;
  timestamp: Date;
  previousHash: string;
  entryHash: string;
  actor: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  document: {
    id: string;
    originalFilename: string;
    deletedAt: Date | null;
  } | null;
}

function toAuditDto(entry: AuditRowWithRelations) {
  return {
    id: entry.id,
    sequenceNum: Number(entry.sequenceNum),
    actorId: entry.actorId,
    action: entry.action,
    documentId: entry.documentId,
    metadata: entry.metadata,
    timestamp: entry.timestamp,
    previousHash: entry.previousHash,
    entryHash: entry.entryHash,
    actor: entry.actor,
    document: entry.document
      ? {
          id: entry.document.id,
          originalFilename: entry.document.originalFilename,
          isDeleted: entry.document.deletedAt !== null,
        }
      : null,
  };
}

const AUDIT_INCLUDE = {
  actor: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  document: {
    select: {
      id: true,
      originalFilename: true,
      deletedAt: true,
    },
  },
} satisfies Prisma.AuditLogInclude;

export async function getDocumentAuditHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const idCheck = uuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }
    const documentId = idCheck.data;

    const queryCheck = auditQuerySchema.safeParse(req.query);
    if (!queryCheck.success) {
      res.status(400).json({
        error: 'Invalid audit query parameters',
        details: queryCheck.error.flatten().fieldErrors,
      });
      return;
    }

    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true, ownerId: true, originalFilename: true, deletedAt: true },
    });

    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    if (doc.ownerId !== user.id && user.role !== 'ADMIN') {
      res.status(403).json({
        error: 'Only the document owner or an administrator can inspect this audit trail',
      });
      return;
    }

    const { page, limit, action, search, order } = queryCheck.data;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      documentId: doc.id,
      ...(action ? { action } : {}),
      ...(search
        ? {
            OR: [
              { actor: { name: { contains: search, mode: 'insensitive' } } },
              { actor: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { sequenceNum: order },
        skip,
        take: limit,
        include: AUDIT_INCLUDE,
      }),
    ]);

    res.status(200).json({
      document: {
        id: doc.id,
        originalFilename: doc.originalFilename,
        isDeleted: doc.deletedAt !== null,
      },
      logs: logs.map(toAuditDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyActivityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const queryCheck = auditQuerySchema.safeParse(req.query);
    if (!queryCheck.success) {
      res.status(400).json({
        error: 'Invalid audit query parameters',
        details: queryCheck.error.flatten().fieldErrors,
      });
      return;
    }

    const { page, limit, action, documentId, search, order } = queryCheck.data;
    const skip = (page - 1) * limit;

    // Owners see their own actions AND all actions performed on documents they own
    const scopeFilter: Prisma.AuditLogWhereInput = {
      OR: [{ actorId: user.id }, { document: { ownerId: user.id } }],
    };

    const where: Prisma.AuditLogWhereInput = {
      AND: [
        scopeFilter,
        ...(action ? [{ action }] : []),
        ...(documentId ? [{ documentId }] : []),
        ...(search
          ? [
              {
                OR: [
                  { actor: { name: { contains: search, mode: 'insensitive' as const } } },
                  { actor: { email: { contains: search, mode: 'insensitive' as const } } },
                  {
                    document: {
                      originalFilename: { contains: search, mode: 'insensitive' as const },
                    },
                  },
                ],
              },
            ]
          : []),
      ],
    };

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { sequenceNum: order },
        skip,
        take: limit,
        include: AUDIT_INCLUDE,
      }),
    ]);

    res.status(200).json({
      logs: logs.map(toAuditDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminAuditHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const queryCheck = auditQuerySchema.safeParse(req.query);
    if (!queryCheck.success) {
      res.status(400).json({
        error: 'Invalid audit query parameters',
        details: queryCheck.error.flatten().fieldErrors,
      });
      return;
    }

    const { page, limit, action, documentId, search, order } = queryCheck.data;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      ...(action ? { action } : {}),
      ...(documentId ? { documentId } : {}),
      ...(search
        ? {
            OR: [
              { actor: { name: { contains: search, mode: 'insensitive' } } },
              { actor: { email: { contains: search, mode: 'insensitive' } } },
              {
                document: {
                  originalFilename: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [total, logs, totalUsers, totalDocuments, totalActiveShares, totalAuditLogs] =
      await Promise.all([
        prisma.auditLog.count({ where }),
        prisma.auditLog.findMany({
          where,
          orderBy: { sequenceNum: order },
          skip,
          take: limit,
          include: AUDIT_INCLUDE,
        }),
        prisma.user.count(),
        prisma.document.count({ where: { deletedAt: null } }),
        prisma.documentPermission.count({ where: { isActive: true } }),
        prisma.auditLog.count(),
      ]);

    res.status(200).json({
      stats: {
        totalUsers,
        totalDocuments,
        totalActiveShares,
        totalAuditLogs,
      },
      logs: logs.map(toAuditDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyAuditHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const verification = await verifyAuditChain(prisma);
    res.status(200).json(verification);
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          _count: {
            select: {
              ownedDocuments: { where: { deletedAt: null } },
              sessions: { where: { expiresAt: { gt: new Date() } } },
            },
          },
        },
      }),
    ]);

    res.status(200).json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
        documentCount: u._count.ownedDocuments,
        activeSessions: u._count.sessions,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}
