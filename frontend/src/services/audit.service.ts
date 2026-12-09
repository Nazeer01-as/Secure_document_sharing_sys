import { api } from './api';
import {
  AdminStats,
  AdminUserRecord,
  AuditAction,
  AuditLogEntry,
  AuditVerificationResult,
  PaginationMeta,
} from '../types';

export interface AuditFilterParams {
  page?: number;
  limit?: number;
  action?: AuditAction | '';
  documentId?: string;
  search?: string;
  order?: 'asc' | 'desc';
}

function buildAuditQuery(params: AuditFilterParams): string {
  const sp = new URLSearchParams();
  sp.set('page', String(params.page ?? 1));
  sp.set('limit', String(params.limit ?? 25));
  sp.set('order', params.order ?? 'desc');
  if (params.action) sp.set('action', params.action);
  if (params.documentId) sp.set('documentId', params.documentId);
  if (params.search?.trim()) sp.set('search', params.search.trim());
  return sp.toString();
}

export const auditService = {
  async getMyActivity(params: AuditFilterParams = {}) {
    const res = await api.get<{ logs: AuditLogEntry[]; pagination: PaginationMeta }>(
      `/api/audit/my-activity?${buildAuditQuery(params)}`
    );
    return res.data;
  },

  async getDocumentAudit(documentId: string, params: AuditFilterParams = {}) {
    const res = await api.get<{
      document: { id: string; originalFilename: string; isDeleted: boolean };
      logs: AuditLogEntry[];
      pagination: PaginationMeta;
    }>(`/api/documents/${documentId}/audit?${buildAuditQuery(params)}`);
    return res.data;
  },

  async verifyIntegrity(): Promise<AuditVerificationResult> {
    const res = await api.get<AuditVerificationResult>('/api/audit/verify');
    return res.data;
  },

  async getAdminAudit(params: AuditFilterParams = {}) {
    const res = await api.get<{
      stats: AdminStats;
      logs: AuditLogEntry[];
      pagination: PaginationMeta;
    }>(`/api/audit/admin?${buildAuditQuery(params)}`);
    return res.data;
  },

  async getAdminUsers(page = 1, limit = 25, search = '') {
    const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) sp.set('search', search.trim());
    const res = await api.get<{
      users: AdminUserRecord[];
      pagination: PaginationMeta;
    }>(`/api/audit/admin/users?${sp.toString()}`);
    return res.data;
  },
};
