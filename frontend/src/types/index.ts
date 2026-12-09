export type UserRole = 'USER' | 'ADMIN';
export type PermissionLevel = 'VIEW' | 'DOWNLOAD';
export type AuditAction =
  | 'REGISTER'
  | 'LOGIN'
  | 'LOGOUT'
  | 'UPLOAD'
  | 'SHARE'
  | 'REVOKE'
  | 'VIEW'
  | 'DOWNLOAD'
  | 'DELETE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ActiveShareSummary {
  id: string;
  permissionLevel: PermissionLevel;
  createdAt: string;
  recipient: {
    id: string;
    name: string;
    email: string;
  };
}

export interface OwnedDocument {
  id: string;
  ownerId: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  activeShareCount: number;
  activeShares: ActiveShareSummary[];
}

export interface SharedDocumentItem {
  permissionId: string;
  permissionLevel: PermissionLevel;
  sharedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  document: {
    id: string;
    ownerId: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    createdAt: string;
  };
}

export interface DocumentMetadataResponse {
  document: {
    id: string;
    ownerId: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    createdAt: string;
    owner: {
      id: string;
      name: string;
      email: string;
    };
  };
  accessLevel: 'OWNER' | 'VIEW' | 'DOWNLOAD';
}

export interface DocumentPermissionRecord {
  id: string;
  permissionLevel: PermissionLevel;
  isActive: boolean;
  createdAt: string;
  revokedAt: string | null;
  recipient: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AuditLogEntry {
  id: string;
  sequenceNum: number;
  actorId: string;
  action: AuditAction;
  documentId: string | null;
  metadata: Record<string, unknown>;
  timestamp: string;
  previousHash: string;
  entryHash: string;
  actor: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  document: {
    id: string;
    originalFilename: string;
    isDeleted: boolean;
  } | null;
}

export interface AuditVerificationResult {
  valid: boolean;
  totalEntries: number;
  verifiedEntries: number;
  firstTamperedId: string | null;
  firstTamperedSequence: number | null;
  reason: string | null;
}

export interface AdminStats {
  totalUsers: number;
  totalDocuments: number;
  totalActiveShares: number;
  totalAuditLogs: number;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  documentCount: number;
  activeSessions: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type SecuritySeverity = 'info' | 'warning' | 'critical';
