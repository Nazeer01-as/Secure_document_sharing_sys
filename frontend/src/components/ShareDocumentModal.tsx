import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Download, Eye, ShieldOff, UserPlus, X } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { DocumentPermissionRecord, PermissionLevel } from '../types';
import { formatDateTime } from '../utils/format';
import { PermissionBadge } from './PermissionBadge';

interface ShareDocumentModalProps {
  documentId: string;
  documentName: string;
  onClose: () => void;
  onChanged?: () => void;
}

export function ShareDocumentModal({
  documentId,
  documentName,
  onClose,
  onChanged,
}: ShareDocumentModalProps) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [permissionLevel, setPermissionLevel] = useState<PermissionLevel>('VIEW');
  const [permissions, setPermissions] = useState<DocumentPermissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<{ permissions: DocumentPermissionRecord[] }>(
        `/api/documents/${documentId}/permissions`
      );
      setPermissions(res.data.permissions);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load permissions'));
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  async function handleShare(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      await apiClient.post(`/api/documents/${documentId}/share`, {
        recipientEmail,
        permissionLevel,
      });
      setRecipientEmail('');
      setSuccessMsg(`Granted ${permissionLevel} access.`);
      await loadPermissions();
      onChanged?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to share document'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(recipientId: string, email: string) {
    setError(null);
    setSuccessMsg(null);
    setRevokingId(recipientId);

    try {
      await apiClient.delete(`/api/documents/${documentId}/share/${recipientId}`);
      setSuccessMsg(`Access immediately revoked for ${email}.`);
      await loadPermissions();
      onChanged?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to revoke access'));
    } finally {
      setRevokingId(null);
    }
  }

  const activePermissions = permissions.filter((p) => p.isActive);
  const revokedPermissions = permissions.filter((p) => !p.isActive);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B1528] px-6 py-4 text-white">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Manage Access &amp; Sharing</h2>
            <p className="truncate text-xs text-slate-300 mt-0.5">{documentName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleShare} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Recipient Email
              </label>
              <input
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                Permission Level
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPermissionLevel('VIEW')}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    permissionLevel === 'VIEW'
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Eye className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">VIEW Only</p>
                    <p className="text-xs text-slate-500">Can view inline; downloads blocked on API</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPermissionLevel('DOWNLOAD')}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    permissionLevel === 'DOWNLOAD'
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Download className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">DOWNLOAD</p>
                    <p className="text-xs text-slate-500">Can view and download file copy</p>
                  </div>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Granting Access...' : 'Grant Access'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
              Active Recipients ({activePermissions.length})
            </h3>

            {loading ? (
              <p className="text-sm text-slate-500">Loading permissions...</p>
            ) : activePermissions.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                Private — not currently shared with anyone.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {activePermissions.map((perm) => (
                  <li key={perm.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {perm.recipient.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{perm.recipient.email}</p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <PermissionBadge level={perm.permissionLevel} />
                      <button
                        type="button"
                        disabled={revokingId === perm.recipient.id}
                        onClick={() => handleRevoke(perm.recipient.id, perm.recipient.email)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        {revokingId === perm.recipient.id ? 'Revoking...' : 'Revoke'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {revokedPermissions.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Revoked History ({revokedPermissions.length})
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-500">
                {revokedPermissions.map((perm) => (
                  <li key={perm.id} className="flex items-center justify-between">
                    <span className="truncate">
                      {perm.recipient.email} ({perm.permissionLevel})
                    </span>
                    <span className="shrink-0">
                      Revoked {perm.revokedAt ? formatDateTime(perm.revokedAt) : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
