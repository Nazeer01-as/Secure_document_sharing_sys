import { api } from './api';
import { DocumentPermissionRecord, PermissionLevel } from '../types';

export const sharingService = {
  async listPermissions(documentId: string): Promise<DocumentPermissionRecord[]> {
    const res = await api.get<{ permissions: DocumentPermissionRecord[] }>(
      `/api/documents/${documentId}/permissions`
    );
    return res.data.permissions;
  },

  async shareDocument(
    documentId: string,
    recipientEmail: string,
    permissionLevel: PermissionLevel
  ) {
    const res = await api.post(`/api/documents/${documentId}/share`, {
      recipientEmail,
      permissionLevel,
    });
    return res.data;
  },

  async revokeAccess(documentId: string, recipientId: string) {
    const res = await api.delete(`/api/documents/${documentId}/share/${recipientId}`);
    return res.data;
  },

  /**
   * Changes an active permission by revoking the current permission and immediately
   * creating the new permission level, respecting backend duplicate-share protection.
   */
  async changePermission(
    documentId: string,
    recipientId: string,
    recipientEmail: string,
    newLevel: PermissionLevel
  ) {
    await sharingService.revokeAccess(documentId, recipientId);
    return sharingService.shareDocument(documentId, recipientEmail, newLevel);
  },
};
