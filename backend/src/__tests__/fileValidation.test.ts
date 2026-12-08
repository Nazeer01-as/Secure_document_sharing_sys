import { describe, expect, it } from 'vitest';
import {
  MAX_FILE_SIZE_BYTES,
  sanitizeFilename,
  validateUploadedFile,
} from '../utils/fileValidation';

describe('File Upload Validation & Magic-Byte Enforcement', () => {
  it('accepts valid PDF, PNG, JPG, and UTF-8 TXT files', () => {
    expect(
      validateUploadedFile({
        originalname: 'contract.pdf',
        mimetype: 'application/pdf',
        size: 10,
        buffer: Buffer.from('%PDF-1.7\n1 0 obj'),
      }).valid
    ).toBe(true);

    expect(
      validateUploadedFile({
        originalname: 'scan.png',
        mimetype: 'image/png',
        size: 16,
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      }).valid
    ).toBe(true);

    expect(
      validateUploadedFile({
        originalname: 'photo.jpg',
        mimetype: 'image/jpeg',
        size: 8,
        buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
      }).valid
    ).toBe(true);

    expect(
      validateUploadedFile({
        originalname: 'notes.txt',
        mimetype: 'text/plain',
        size: 12,
        buffer: Buffer.from('Hello Vault!', 'utf8'),
      }).valid
    ).toBe(true);
  });

  it('rejects a malicious script disguised with a .pdf extension and application/pdf MIME type', () => {
    const result = validateUploadedFile({
      originalname: 'invoice.pdf',
      mimetype: 'application/pdf',
      size: 25,
      buffer: Buffer.from('<script>alert(1)</script>'),
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('signature');
  });

  it('rejects binary payloads disguised as .txt', () => {
    const result = validateUploadedFile({
      originalname: 'binary.txt',
      mimetype: 'text/plain',
      size: 8,
      buffer: Buffer.from([0x4d, 0x5a, 0x00, 0x00, 0x01]),
    });
    expect(result.valid).toBe(false);
  });

  it('rejects disallowed extensions like .html or .exe', () => {
    const result = validateUploadedFile({
      originalname: 'payload.html',
      mimetype: 'text/html',
      size: 15,
      buffer: Buffer.from('<html></html>'),
    });
    expect(result.valid).toBe(false);
  });

  it('rejects empty files and files exceeding 10MB', () => {
    expect(
      validateUploadedFile({
        originalname: 'empty.txt',
        mimetype: 'text/plain',
        size: 0,
        buffer: Buffer.alloc(0),
      }).valid
    ).toBe(false);

    expect(
      validateUploadedFile({
        originalname: 'huge.pdf',
        mimetype: 'application/pdf',
        size: MAX_FILE_SIZE_BYTES + 1,
        buffer: Buffer.from('%PDF-1.7'),
      }).valid
    ).toBe(false);
  });

  it('sanitizes path traversal and header injection characters in filenames', () => {
    expect(sanitizeFilename('../../secret\r\n"file".pdf')).toBe('secret___file_.pdf');
  });
});
