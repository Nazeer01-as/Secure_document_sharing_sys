import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Plus } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { Modal } from '../../components/common/Modal';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  AccessPermissionTable,
  FlattenedPermissionRow,
} from '../../components/security/AccessPermissionTable';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { documentService } from '../../services/document.service';
import { sharingService } from '../../services/sharing.service';
import { OwnedDocument, PermissionLevel } from '../../types';

export function AccessManagementPage() {
  const { showToast } = useToast();

  const [ownedDocs, setOwnedDocs] = useState<OwnedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [permFilter, setPermFilter] = useState<'ALL' | PermissionLevel>('ALL');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<FlattenedPermissionRow | null>(null);
  const [revoking, setRevoking] = useState(false);

  const [grantPickerOpen, setGrantPickerOpen] = useState(false);
  const [shareDocTarget, setShareDocTarget] = useState<OwnedDocument | null>(null);

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await documentService.listOwned(1, 100);
      setOwnedDocs(data.documents);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load access permissions'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const rows: FlattenedPermissionRow[] = useMemo(() => {
    const flattened: FlattenedPermissionRow[] = [];
    for (const doc of ownedDocs) {
      for (const share of doc.activeShares) {
        flattened.push({
          permissionId: share.id,
          documentId: doc.id,
          documentName: doc.originalFilename,
          mimeType: doc.mimeType,
          recipientId: share.recipient.id,
          recipientName: share.recipient.name,
          recipientEmail: share.recipient.email,
          permissionLevel: share.permissionLevel,
          grantedAt: share.createdAt,
        });
      }
    }
    return flattened;
  }, [ownedDocs]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (permFilter !== 'ALL' && r.permissionLevel !== permFilter) return false;
      if (
        q &&
        !r.documentName.toLowerCase().includes(q) &&
        !r.recipientName.toLowerCase().includes(q) &&
        !r.recipientEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, search, permFilter]);

  async function handleChangePermission(
    row: FlattenedPermissionRow,
    nextLevel: PermissionLevel
  ) {
    setBusyId(row.permissionId);
    try {
      await sharingService.changePermission(
        row.documentId,
        row.recipientId,
        row.recipientEmail,
        nextLevel
      );
      showToast({
        variant: 'success',
        title: 'Permission Updated',
        description: `${row.recipientEmail} now has ${nextLevel} access to ${row.documentName}.`,
      });
      await loadPermissions();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Permission Change Failed',
        description: getApiErrorMessage(err, 'Unable to update permission'),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRevoke() {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await sharingService.revokeAccess(revokeTarget.documentId, revokeTarget.recipientId);
      showToast({
        variant: 'info',
        title: 'Access Revoked Immediately',
        description: `${revokeTarget.recipientEmail} can no longer access ${revokeTarget.documentName}.`,
      });
      setRevokeTarget(null);
      await loadPermissions();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Revocation Failed',
        description: getApiErrorMessage(err, 'Unable to revoke document access'),
      });
    } finally {
      setRevoking(false);
    }
  }

  return (
    <PageContainer
      title="Access Management"
      subtitle="Control who can access your confidential documents."
      actions={
        <button
          type="button"
          onClick={() => {
            if (ownedDocs.length === 0) {
              showToast({
                variant: 'info',
                title: 'No Owned Documents',
                description: 'Upload a document first before granting access.',
              });
              return;
            }
            setGrantPickerOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Grant Access
        </button>
      }
    >
      {error && <ErrorState message={error} onRetry={loadPermissions} />}

      <div className="grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search document, recipient name, or email..."
          ariaLabel="Search active permissions"
        />
        <Select
          aria-label="Filter by permission level"
          value={permFilter}
          onChange={(e) => setPermFilter(e.target.value as 'ALL' | PermissionLevel)}
        >
          <option value="ALL">All Permission Levels</option>
          <option value="VIEW">VIEW Only</option>
          <option value="DOWNLOAD">DOWNLOAD</option>
        </Select>
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
          <TableSkeleton rows={5} />
        </div>
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title={rows.length === 0 ? 'No active sharing permissions' : 'No matching permissions'}
          description={
            rows.length === 0
              ? 'All of your documents are currently private. Use Grant Access to share a file securely.'
              : 'Adjust your search or permission filter to view active shares.'
          }
        />
      ) : (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <AccessPermissionTable
            rows={filteredRows}
            busyId={busyId}
            onChangePermission={handleChangePermission}
            onRequestRevoke={(row) => setRevokeTarget(row)}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={confirmRevoke}
        loading={revoking}
        variant="warning"
        title="Revoke Document Access?"
        description="The selected user will no longer be able to access this document through TrustVault."
        confirmLabel="Revoke Access"
      />

      <Modal
        open={grantPickerOpen}
        onClose={() => setGrantPickerOpen(false)}
        title="Select Document to Share"
        maxWidthClass="max-w-lg"
      >
        <ul className="divide-y divide-[#E2E8F0] rounded-[10px] border border-[#E2E8F0]">
          {ownedDocs.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="truncate text-sm font-medium text-[#101C2C]">
                {doc.originalFilename}
              </span>
              <button
                type="button"
                onClick={() => {
                  setGrantPickerOpen(false);
                  setShareDocTarget(doc);
                }}
                className="shrink-0 rounded-[8px] bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Manage
              </button>
            </li>
          ))}
        </ul>
      </Modal>

      {shareDocTarget && (
        <ShareDocumentModal
          documentId={shareDocTarget.id}
          documentName={shareDocTarget.originalFilename}
          onClose={() => setShareDocTarget(null)}
          onChanged={loadPermissions}
        />
      )}
    </PageContainer>
  );
}
