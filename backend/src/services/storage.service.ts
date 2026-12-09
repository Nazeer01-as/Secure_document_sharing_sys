import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';

export interface StorageService {
  uploadFile(storageKey: string, buffer: Buffer, mimeType: string): Promise<void>;
  downloadFile(storageKey: string): Promise<Buffer>;
  deleteFile(storageKey: string): Promise<void>;
}

/**
 * Private PostgreSQL BYTEA storage adapter (works with Neon / standard PostgreSQL).
 * Files are stored in a dedicated table and streamed strictly server-side.
 */
export class PostgresStorageService implements StorageService {
  async uploadFile(storageKey: string, buffer: Buffer): Promise<void> {
    await prisma.documentBlob.create({
      data: {
        storageKey,
        data: Uint8Array.from(buffer),
      },
    });
  }

  async downloadFile(storageKey: string): Promise<Buffer> {
    const blob = await prisma.documentBlob.findUnique({
      where: { storageKey },
      select: { data: true },
    });

    if (!blob) {
      throw new Error('File not found in storage');
    }

    return Buffer.from(blob.data);
  }

  async deleteFile(storageKey: string): Promise<void> {
    await prisma.documentBlob.deleteMany({
      where: { storageKey },
    });
  }
}

/**
 * Private Supabase Storage implementation accessed strictly server-side using the service role key.
 * Never generates or exposes public URLs or long-lived signed URLs.
 */
export class SupabaseStorageService implements StorageService {
  private client: SupabaseClient | null = null;

  private getClient(): SupabaseClient {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase storage credentials are not configured');
    }

    if (!this.client) {
      this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
    }

    return this.client;
  }

  async uploadFile(storageKey: string, buffer: Buffer, mimeType: string): Promise<void> {
    const client = this.getClient();
    const { error } = await client.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .upload(storageKey, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }
  }

  async downloadFile(storageKey: string): Promise<Buffer> {
    const client = this.getClient();
    const { data, error } = await client.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .download(storageKey);

    if (error || !data) {
      throw new Error(`Storage download failed: ${error?.message ?? 'Missing file payload'}`);
    }

    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async deleteFile(storageKey: string): Promise<void> {
    const client = this.getClient();
    const { error } = await client.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .remove([storageKey]);

    if (error) {
      throw new Error(`Storage delete failed: ${error.message}`);
    }
  }
}

/**
 * In-memory storage adapter strictly for isolated automated tests.
 */
export class InMemoryStorageService implements StorageService {
  private readonly store = new Map<string, Buffer>();

  async uploadFile(storageKey: string, buffer: Buffer): Promise<void> {
    this.store.set(storageKey, Buffer.from(buffer));
  }

  async downloadFile(storageKey: string): Promise<Buffer> {
    const found = this.store.get(storageKey);
    if (!found) {
      throw new Error('File not found in storage');
    }
    return Buffer.from(found);
  }

  async deleteFile(storageKey: string): Promise<void> {
    this.store.delete(storageKey);
  }

  has(storageKey: string): boolean {
    return this.store.has(storageKey);
  }
}

export const defaultStorageService: StorageService =
  env.STORAGE_PROVIDER === 'supabase'
    ? new SupabaseStorageService()
    : new PostgresStorageService();
