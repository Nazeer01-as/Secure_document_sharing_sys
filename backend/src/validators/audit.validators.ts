import { AuditAction } from '@prisma/client';
import { z } from 'zod';

export const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  action: z.nativeEnum(AuditAction).optional(),
  documentId: z.string().uuid('Invalid document ID filter').optional(),
  search: z.string().trim().max(120).optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});
