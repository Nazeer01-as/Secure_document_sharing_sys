import { z } from 'zod';

export const uuidParamSchema = z.string().uuid('Invalid resource ID format');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const shareDocumentSchema = z.object({
  recipientEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email('Invalid recipient email address'),
  permissionLevel: z.enum(['VIEW', 'DOWNLOAD'], {
    errorMap: () => ({ message: 'Permission level must be VIEW or DOWNLOAD' }),
  }),
});
