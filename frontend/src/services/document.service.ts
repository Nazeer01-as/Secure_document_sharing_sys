import { api } from './api';
import {
  DocumentMetadataResponse,
  OwnedDocument,
  PaginationMeta,
  SharedDocumentItem,
} from '../types';

export const documentService = {
  async upload(
    file: File,
    customName?: string,
    onProgress?: (percent: number) => void
  ): Promise<{ id: string; originalFilename: string }> {
    const formData = new FormData();
    if (customName && customName.trim()) {
      const extIndex = file.name.lastIndexOf('.');
      const ext = extIndex >= 0 ? file.name.slice(extIndex) : '';
      const trimmed = customName.trim();
      const finalName =
        ext && !trimmed.toLowerCase().endsWith(ext.toLowerCase())
          ? `${trimmed}${ext}`
          : trimmed;
      formData.append('file', file, finalName);
    } else {
      formData.append('file', file);
    }

    const res = await api.post<{ document: { id: string; originalFilename: string } }>(
      '/api/documents/upload',
      formData,
      {
        onUploadProgress(evt) {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      }
    );
    return res.data.document;
  },

  async listOwned(page = 1, limit = 20) {
    const res = await api.get<{ documents: OwnedDocument[]; pagination: PaginationMeta }>(
      `/api/documents/owned?page=${page}&limit=${limit}`
    );
    return res.data;
  },

  async listShared(page = 1, limit = 20) {
    const res = await api.get<{ documents: SharedDocumentItem[]; pagination: PaginationMeta }>(
      `/api/documents/shared?page=${page}&limit=${limit}`
    );
    return res.data;
  },

  async getMetadata(id: string) {
    const res = await api.get<DocumentMetadataResponse>(`/api/documents/${id}`);
    return res.data;
  },

  async viewBlob(id: string): Promise<Blob> {
    const res = await api.get<Blob>(`/api/documents/${id}/view`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async downloadBlob(id: string): Promise<Blob> {
    const res = await api.get<Blob>(`/api/documents/${id}/download`, {
      responseType: 'blob',
    });
    return res.data;
  },

  async triggerBrowserDownload(id: string, filename: string): Promise<void> {
    const blob = await documentService.downloadBlob(id);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  async deleteDocument(id: string): Promise<void> {
    await api.delete(`/api/documents/${id}`);
  },
};
