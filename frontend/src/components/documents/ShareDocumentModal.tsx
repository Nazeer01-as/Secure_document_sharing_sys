import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Download, Eye, ShieldOff, UserPlus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { sharingService } from '../../services/sharing.service';
import { DocumentPermissionRecord, PermissionLevel } from '../../types';
import { formatDateTime } from '../../utils/format';
import { Modal } from '../common/Modal';
import { FormField } from '../forms/FormField';
import { Input } from '../forms/Input';
import { PermissionBadge } from './PermissionBadge';

interface ShareDocumentModalProps {
  open?: boolean;
  documentId: string;
  documentName: string;
  onClose: () => void;
  onChanged?: () => void;
}

export function ShareDocumentModal({
  open = true,
  documentId,
  documentName,
  onClose,
  onChanged,
}: ShareDocumentModalProps) {
  const { showToast } = useToast();
  const [recipientEmail, setRecipientEmail] = useState('');
  const [permissionLevel, setPermissionLevel] = useState<PermissionLevel>('VIEW');
  const [permissions, setPermissions] = useState<DocumentPermissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await sharingService.listPermissions(documentId);
      setPermissions(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load permissions'));
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (open) loadPermissions();
  }, [open, loadPermissions]);

  async function handleShare(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await sharingService.shareDocument(documentId, recipientEmail, permissionLevel);
      showToast({
        variant: 'success',
        title: 'Access Granted',
        description: `${recipientEmail} granted ${permissionLevel} permission.`,
      });
      setRecipientEmail('');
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
    setRevokingId(recipientId);

    try {
      await sharingService.revokeAccess(documentId, recipientId);
      showToast({
        variant: 'info',
        title: 'Access Revoked Immediately',
        description: `${email} can no longer view or download this document.`,
      });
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
    <Modal
      open={open}
      onClose={onClose}
      title="Share Securely"
      subtitle="Grant access only to the people who need this document."
    >
      <div className="space-y-6">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Selected Document
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-[#101C2C]">{documentName}</p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleShare} className="space-y-4">
          <FormField label="Recipient Email" htmlFor="share-recipient-email" required>
            <Input
              id="share-recipient-email"
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="colleague@enterprise.com"
            />
          </FormField>

          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Permission Level
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPermissionLevel('VIEW')}
                className={`flex items-start gap-3 rounded-[10px] border p-3.5 text-left transition ${
                  permissionLevel === 'VIEW'
                    ? 'border-[#2563EB] bg-[#DBEAFE]/50 ring-1 ring-[#2563EB]'
                    : 'border-[#E2E8F0] hover:border-[#C0C7D1]'
                }`}
              >
                <Eye className="h-4 w-4 text-[#2563EB] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#101C2C]">VIEW</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Can view, cannot use the application&apos;s download endpoint.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPermissionLevel('DOWNLOAD')}
                className={`flex items-start gap-3 rounded-[10px] border p-3.5 text-left transition ${
                  permissionLevel === 'DOWNLOAD'
                    ? 'border-[#16A34A] bg-green-50/70 ring-1 ring-[#16A34A]'
                    : 'border-[#E2E8F0] hover:border-[#C0C7D1]'
                }`}
              >
                <Download className="h-4 w-4 text-[#16A34A] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#101C2C]">DOWNLOAD</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Can view and download authorized copies.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[#C0C7D1] bg-white px-4 py-2 text-sm font-medium text-[#101C2C] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Granting...' : 'Grant Access'}
            </button>
          </div>
        </form>

        <div className="border-t border-[#E2E8F0] pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Active Recipients ({activePermissions.length})
          </h3>

          {loading ? (
            <p className="text-xs text-slate-500">Loading active shares...</p>
          ) : activePermissions.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-[#C0C7D1] p-4 text-center text-xs text-slate-500">
              Private — no active external recipients.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] rounded-[10px] border border-[#E2E8F0]">
              {activePermissions.map((perm) => (
                <li
                  key={perm.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101C2C]">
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
                      className="inline-flex items-center gap-1 rounded-[8px] border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-red-100 disabled:opacity-50"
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
          <div className="border-t border-[#E2E8F0] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Revoked History ({revokedPermissions.length})
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-500">
              {revokedPermissions.map((perm) => (
                <li key={perm.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {perm.recipient.email} · {perm.permissionLevel}
                  </span>
                  <span className="shrink-0">
                    {perm.revokedAt ? `Revoked ${formatDateTime(perm.revokedAt)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
