import { AuditAction, SecuritySeverity } from '../types';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatFileTypeLabel(mimeType: string, filename: string): string {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'image/png') return 'PNG';
  if (mimeType === 'image/jpeg') return 'JPG';
  if (mimeType === 'text/plain') return 'TXT';
  if (mimeType === 'application/msword') return 'DOC';
  if (mimeType.includes('wordprocessingml')) return 'DOCX';
  const ext = filename.split('.').pop()?.toUpperCase();
  return ext || 'FILE';
}

export function formatActionLabel(action: AuditAction): string {
  const labels: Record<AuditAction, string> = {
    REGISTER: 'Account Registered',
    LOGIN: 'User Login',
    LOGOUT: 'Session Ended',
    UPLOAD: 'Document Uploaded',
    SHARE: 'Access Granted',
    REVOKE: 'Access Revoked',
    VIEW: 'Document Viewed',
    DOWNLOAD: 'Document Downloaded',
    DELETE: 'Document Deleted',
  };
  return labels[action] || action;
}

export function getActionSeverity(action: AuditAction): SecuritySeverity {
  if (action === 'DELETE' || action === 'REVOKE') return 'warning';
  return 'info';
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'U';
}

export interface PasswordStrengthResult {
  score: number; // 0..4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong';
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label =
    score <= 1 ? 'Too weak' : score === 2 ? 'Weak' : score === 3 ? 'Fair' : 'Strong';
  return { score, label, checks };
}
