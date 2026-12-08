import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { appendAuditLog } from '../services/audit.service';
import { StorageService } from '../services/storage.service';
import { sanitizeFilename, validateUploadedFile } from '../utils/fileValidation';
import {
  paginationQuerySchema,
  shareDocumentSchema,
  uuidParamSchema,
} from '../validators/document.validators';

function toDocumentDto(doc: {
  id: string;
  ownerId: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  createdAt: Date;
}) {
  return {
    id: doc.id,
    ownerId: doc.ownerId,
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    createdAt: doc.createdAt,
  };
}

function encodeContentDispositionFilename(filename: string): string {
  const safe = sanitizeFilename(filename).replace(/"/g, '_');
  const encoded = encodeURIComponent(safe);
  return `filename="${safe}"; filename*=UTF-8''${encoded}`;
}

export function createDocumentController(storageService: StorageService) {
  async function uploadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }

      const validation = validateUploadedFile({
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        buffer: req.file.buffer,
      });

      if (!validation.valid || !validation.safeFilename || !validation.extension || !validation.canonicalMimeType) {
        res.status(400).json({ error: validation.error ?? 'Invalid file' });
        return;
      }

      const storageKey = `documents/${user.id}/${crypto.randomUUID()}${validation.extension}`;

      await storageService.uploadFile(storageKey, req.file.buffer, validation.canonicalMimeType);

      let documentRecord;
      try {
        documentRecord = await prisma.$transaction(async (tx) => {
          const created = await tx.document.create({
            data: {
              ownerId: user.id,
              originalFilename: validation.safeFilename!,
              storageKey,
              mimeType: validation.canonicalMimeType!,
              fileSize: req.file!.size,
            },
          });

          await appendAuditLog(tx, {
            actorId: user.id,
            action: 'UPLOAD',
            documentId: created.id,
            metadata: {
              filename: created.originalFilename,
              mimeType: created.mimeType,
              fileSize: created.fileSize,
            },
          });

          return created;
        });
      } catch (dbErr) {
        // Compensate: remove uploaded file if DB transaction failed
        await storageService.deleteFile(storageKey).catch(() => undefined);
        throw dbErr;
      }

      res.status(201).json({
        document: toDocumentDto(documentRecord),
      });
    } catch (err) {
      next(err);
    }
  }

  async function listOwnedDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const query = paginationQuerySchema.safeParse(req.query);
      if (!query.success) {
        res.status(400).json({ error: 'Invalid pagination parameters' });
        return;
      }

      const { page, limit } = query.data;
      const skip = (page - 1) * limit;

      const [total, docs] = await Promise.all([
        prisma.document.count({
          where: { ownerId: user.id, deletedAt: null },
        }),
        prisma.document.findMany({
          where: { ownerId: user.id, deletedAt: null },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            originalFilename: true,
            mimeType: true,
            fileSize: true,
            createdAt: true,
            permissions: {
              where: { isActive: true },
              select: {
                id: true,
                permissionLevel: true,
                createdAt: true,
                recipient: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        }),
      ]);

      res.status(200).json({
        documents: docs.map((d) => ({
          id: d.id,
          ownerId: d.ownerId,
          originalFilename: d.originalFilename,
          mimeType: d.mimeType,
          fileSize: d.fileSize,
          createdAt: d.createdAt,
          activeShareCount: d.permissions.length,
          activeShares: d.permissions,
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

  async function listSharedDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const query = paginationQuerySchema.safeParse(req.query);
      if (!query.success) {
        res.status(400).json({ error: 'Invalid pagination parameters' });
        return;
      }

      const { page, limit } = query.data;
      const skip = (page - 1) * limit;

      const whereClause: Prisma.DocumentPermissionWhereInput = {
        recipientId: user.id,
        isActive: true,
        document: { deletedAt: null },
      };

      const [total, shares] = await Promise.all([
        prisma.documentPermission.count({ where: whereClause }),
        prisma.documentPermission.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          select: {
            id: true,
            permissionLevel: true,
            createdAt: true,
            owner: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            document: {
              select: {
                id: true,
                ownerId: true,
                originalFilename: true,
                mimeType: true,
                fileSize: true,
                createdAt: true,
              },
            },
          },
        }),
      ]);

      res.status(200).json({
        documents: shares.map((s) => ({
          permissionId: s.id,
          permissionLevel: s.permissionLevel,
          sharedAt: s.createdAt,
          owner: s.owner,
          document: s.document,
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

  async function getDocumentMetadata(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const idCheck = uuidParamSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        res.status(400).json({ error: 'Invalid document ID' });
        return;
      }
      const documentId = idCheck.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: {
          id: true,
          ownerId: true,
          originalFilename: true,
          mimeType: true,
          fileSize: true,
          createdAt: true,
          owner: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      if (doc.ownerId === user.id) {
        res.status(200).json({
          document: {
            id: doc.id,
            ownerId: doc.ownerId,
            originalFilename: doc.originalFilename,
            mimeType: doc.mimeType,
            fileSize: doc.fileSize,
            createdAt: doc.createdAt,
            owner: doc.owner,
          },
          accessLevel: 'OWNER',
        });
        return;
      }

      const permission = await prisma.documentPermission.findFirst({
        where: {
          documentId: doc.id,
          recipientId: user.id,
          isActive: true,
        },
        select: { permissionLevel: true },
      });

      if (!permission) {
        res.status(403).json({ error: 'You are not authorized to access this document' });
        return;
      }

      res.status(200).json({
        document: {
          id: doc.id,
          ownerId: doc.ownerId,
          originalFilename: doc.originalFilename,
          mimeType: doc.mimeType,
          fileSize: doc.fileSize,
          createdAt: doc.createdAt,
          owner: doc.owner,
        },
        accessLevel: permission.permissionLevel,
      });
    } catch (err) {
      next(err);
    }
  }

  async function viewDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const idCheck = uuidParamSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        res.status(400).json({ error: 'Invalid document ID' });
        return;
      }
      const documentId = idCheck.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: {
          id: true,
          ownerId: true,
          originalFilename: true,
          storageKey: true,
          mimeType: true,
        },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      let permissionUsed: string = 'OWNER';
      if (doc.ownerId !== user.id) {
        const permission = await prisma.documentPermission.findFirst({
          where: {
            documentId: doc.id,
            recipientId: user.id,
            isActive: true,
          },
          select: { permissionLevel: true },
        });

        if (!permission) {
          res.status(403).json({ error: 'Access denied: no active permission to view document' });
          return;
        }
        permissionUsed = permission.permissionLevel;
      }

      const fileBuffer = await storageService.downloadFile(doc.storageKey);

      await prisma.$transaction(async (tx) => {
        await appendAuditLog(tx, {
          actorId: user.id,
          action: 'VIEW',
          documentId: doc.id,
          metadata: {
            filename: doc.originalFilename,
            permissionUsed,
          },
        });
      });

      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('Content-Disposition', `inline; ${encodeContentDispositionFilename(doc.originalFilename)}`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');

      res.status(200).send(fileBuffer);
    } catch (err) {
      next(err);
    }
  }

  async function downloadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const idCheck = uuidParamSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        res.status(400).json({ error: 'Invalid document ID' });
        return;
      }
      const documentId = idCheck.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: {
          id: true,
          ownerId: true,
          originalFilename: true,
          storageKey: true,
          mimeType: true,
        },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      let permissionUsed: string = 'OWNER';
      if (doc.ownerId !== user.id) {
        const permission = await prisma.documentPermission.findFirst({
          where: {
            documentId: doc.id,
            recipientId: user.id,
            isActive: true,
          },
          select: { permissionLevel: true },
        });

        if (!permission) {
          res.status(403).json({ error: 'Access denied: no active permission' });
          return;
        }

        if (permission.permissionLevel !== 'DOWNLOAD') {
          res.status(403).json({ error: 'Access denied: DOWNLOAD permission is required' });
          return;
        }

        permissionUsed = permission.permissionLevel;
      }

      const fileBuffer = await storageService.downloadFile(doc.storageKey);

      await prisma.$transaction(async (tx) => {
        await appendAuditLog(tx, {
          actorId: user.id,
          action: 'DOWNLOAD',
          documentId: doc.id,
          metadata: {
            filename: doc.originalFilename,
            permissionUsed,
          },
        });
      });

      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; ${encodeContentDispositionFilename(doc.originalFilename)}`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');

      res.status(200).send(fileBuffer);
    } catch (err) {
      next(err);
    }
  }

  async function deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const idCheck = uuidParamSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        res.status(400).json({ error: 'Invalid document ID' });
        return;
      }
      const documentId = idCheck.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: {
          id: true,
          ownerId: true,
          originalFilename: true,
          storageKey: true,
        },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      if (doc.ownerId !== user.id) {
        res.status(403).json({ error: 'Only the document owner can delete this document' });
        return;
      }

      // Purge sensitive bytes from private storage while preserving audit trail integrity
      await storageService.deleteFile(doc.storageKey);

      const now = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.document.update({
          where: { id: doc.id },
          data: { deletedAt: now },
        });

        await tx.documentPermission.updateMany({
          where: { documentId: doc.id, isActive: true },
          data: { isActive: false, revokedAt: now },
        });

        await appendAuditLog(tx, {
          actorId: user.id,
          action: 'DELETE',
          documentId: doc.id,
          metadata: {
            filename: doc.originalFilename,
          },
        });
      });

      res.status(200).json({ message: 'Document deleted successfully' });
    } catch (err) {
      next(err);
    }
  }

  async function shareDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const idCheck = uuidParamSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        res.status(400).json({ error: 'Invalid document ID' });
        return;
      }
      const documentId = idCheck.data;

      const parsed = shareDocumentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const { recipientEmail, permissionLevel } = parsed.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: { id: true, ownerId: true, originalFilename: true },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      if (doc.ownerId !== user.id) {
        res.status(403).json({ error: 'Only the document owner can share this document' });
        return;
      }

      const recipient = await prisma.user.findUnique({
        where: { email: recipientEmail },
        select: { id: true, name: true, email: true },
      });

      if (!recipient) {
        res.status(404).json({ error: 'Recipient user not found' });
        return;
      }

      if (recipient.id === user.id) {
        res.status(400).json({ error: 'Cannot share a document with yourself' });
        return;
      }

      const existingActive = await prisma.documentPermission.findFirst({
        where: {
          documentId: doc.id,
          recipientId: recipient.id,
          isActive: true,
        },
        select: { id: true },
      });

      if (existingActive) {
        res.status(409).json({
          error: 'Document is already shared with this user. Revoke existing access first.',
        });
        return;
      }

      const permission = await prisma.$transaction(async (tx) => {
        const createdPermission = await tx.documentPermission.create({
          data: {
            documentId: doc.id,
            ownerId: user.id,
            recipientId: recipient.id,
            permissionLevel,
            isActive: true,
          },
          select: {
            id: true,
            documentId: true,
            permissionLevel: true,
            isActive: true,
            createdAt: true,
            recipient: {
              select: { id: true, name: true, email: true },
            },
          },
        });

        await appendAuditLog(tx, {
          actorId: user.id,
          action: 'SHARE',
          documentId: doc.id,
          metadata: {
            filename: doc.originalFilename,
            recipientId: recipient.id,
            recipientEmail: recipient.email,
            permissionLevel,
          },
        });

        return createdPermission;
      });

      res.status(201).json({ permission });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        res.status(409).json({
          error: 'Document is already shared with this user. Revoke existing access first.',
        });
        return;
      }
      next(err);
    }
  }

  async function listDocumentPermissions(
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

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: { id: true, ownerId: true },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      if (doc.ownerId !== user.id) {
        res.status(403).json({ error: 'Only the document owner can view sharing permissions' });
        return;
      }

      const permissions = await prisma.documentPermission.findMany({
        where: { documentId: doc.id },
        orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          permissionLevel: true,
          isActive: true,
          createdAt: true,
          revokedAt: true,
          recipient: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      res.status(200).json({ permissions });
    } catch (err) {
      next(err);
    }
  }

  async function revokeDocumentPermission(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const user = req.user!;
      const docIdCheck = uuidParamSchema.safeParse(req.params.id);
      const recipientIdCheck = uuidParamSchema.safeParse(req.params.recipientId);

      if (!docIdCheck.success || !recipientIdCheck.success) {
        res.status(400).json({ error: 'Invalid document or recipient ID' });
        return;
      }

      const documentId = docIdCheck.data;
      const recipientId = recipientIdCheck.data;

      const doc = await prisma.document.findFirst({
        where: { id: documentId, deletedAt: null },
        select: { id: true, ownerId: true, originalFilename: true },
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }

      if (doc.ownerId !== user.id) {
        res.status(403).json({ error: 'Only the document owner can revoke permissions' });
        return;
      }

      const activePermission = await prisma.documentPermission.findFirst({
        where: {
          documentId: doc.id,
          recipientId,
          isActive: true,
        },
        include: {
          recipient: { select: { email: true } },
        },
      });

      if (!activePermission) {
        res.status(404).json({ error: 'Active sharing permission not found for this user' });
        return;
      }

      const revokedAt = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.documentPermission.update({
          where: { id: activePermission.id },
          data: {
            isActive: false,
            revokedAt,
          },
        });

        await appendAuditLog(tx, {
          actorId: user.id,
          action: 'REVOKE',
          documentId: doc.id,
          metadata: {
            filename: doc.originalFilename,
            recipientId,
            recipientEmail: activePermission.recipient.email,
            revokedPermissionLevel: activePermission.permissionLevel,
          },
        });
      });

      res.status(200).json({
        message: 'Access revoked immediately',
        revokedAt,
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    uploadDocument,
    listOwnedDocuments,
    listSharedDocuments,
    getDocumentMetadata,
    viewDocument,
    downloadDocument,
    deleteDocument,
    shareDocument,
    listDocumentPermissions,
    revokeDocumentPermission,
  };
}
