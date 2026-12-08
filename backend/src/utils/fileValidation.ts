import path from 'node:path';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface AllowedFileType {
  extension: string;
  mimeTypes: string[];
  canonicalMimeType: string;
}

const ALLOWED_EXTENSIONS: Record<string, AllowedFileType> = {
  '.pdf': {
    extension: '.pdf',
    mimeTypes: ['application/pdf'],
    canonicalMimeType: 'application/pdf',
  },
  '.doc': {
    extension: '.doc',
    mimeTypes: ['application/msword'],
    canonicalMimeType: 'application/msword',
  },
  '.docx': {
    extension: '.docx',
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
    ],
    canonicalMimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  '.txt': {
    extension: '.txt',
    mimeTypes: ['text/plain'],
    canonicalMimeType: 'text/plain',
  },
  '.png': {
    extension: '.png',
    mimeTypes: ['image/png'],
    canonicalMimeType: 'image/png',
  },
  '.jpg': {
    extension: '.jpg',
    mimeTypes: ['image/jpeg', 'image/jpg'],
    canonicalMimeType: 'image/jpeg',
  },
  '.jpeg': {
    extension: '.jpeg',
    mimeTypes: ['image/jpeg', 'image/jpg'],
    canonicalMimeType: 'image/jpeg',
  },
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  safeFilename?: string;
  extension?: string;
  canonicalMimeType?: string;
}

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || 'document');
  // Strip control characters, newlines, quotes, and path-like chars to prevent header injection
  const cleaned = base
    .replace(/[\x00-\x1f\x7f"\\/<>:*?|]/g, '_')
    .trim()
    .slice(0, 255);
  return cleaned || 'document';
}

function hasMagicBytes(ext: string, buffer: Buffer): boolean {
  if (buffer.length === 0) return false;

  switch (ext) {
    case '.pdf':
      return buffer.subarray(0, 5).toString('ascii') === '%PDF-';

    case '.png':
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );

    case '.jpg':
    case '.jpeg':
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );

    case '.doc':
      // OLE2 Compound Binary File signature
      return (
        buffer.length >= 8 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0 &&
        buffer[4] === 0xa1 &&
        buffer[5] === 0xb1 &&
        buffer[6] === 0x1a &&
        buffer[7] === 0xe1
      );

    case '.docx': {
      // ZIP local file header (PK\x03\x04) + OOXML marker
      const isZip =
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04;
      if (!isZip) return false;
      const sample = buffer.subarray(0, Math.min(buffer.length, 65536)).toString('latin1');
      return sample.includes('[Content_Types].xml') || sample.includes('word/');
    }

    case '.txt': {
      // Reject binary null bytes and invalid UTF-8 byte sequences
      if (buffer.includes(0x00)) return false;
      try {
        const decoder = new TextDecoder('utf-8', { fatal: true });
        decoder.decode(buffer);
        return true;
      } catch {
        return false;
      }
    }

    default:
      return false;
  }
}

/**
 * Validates file size, extension, declared MIME type, and actual binary magic bytes.
 */
export function validateUploadedFile(file: {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}): FileValidationResult {
  if (!file || !file.buffer || file.size <= 0) {
    return { valid: false, error: 'Uploaded file is empty' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File exceeds maximum allowed size of 10MB' };
  }

  const safeFilename = sanitizeFilename(file.originalname);
  const ext = path.extname(safeFilename).toLowerCase();
  const allowed = ALLOWED_EXTENSIONS[ext];

  if (!allowed) {
    return {
      valid: false,
      error: 'Unsupported file extension. Allowed: PDF, DOC, DOCX, TXT, PNG, JPG',
    };
  }

  const normalizedMime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
  if (!allowed.mimeTypes.includes(normalizedMime)) {
    return {
      valid: false,
      error: 'Declared MIME type does not match allowed file type',
    };
  }

  if (!hasMagicBytes(ext, file.buffer)) {
    return {
      valid: false,
      error: 'File content signature does not match declared file type',
    };
  }

  return {
    valid: true,
    safeFilename,
    extension: ext,
    canonicalMimeType: allowed.canonicalMimeType,
  };
}
