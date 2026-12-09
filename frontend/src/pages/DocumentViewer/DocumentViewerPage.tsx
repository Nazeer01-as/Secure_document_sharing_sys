import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileWarning,
  History,
  KeyRound,
  Lock,
  Share2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { FileIcon } from '../../components/documents/FileIcon';
import { PermissionBadge } from '../../components/documents/PermissionBadge';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { PageContainer } from '../../components/layout/PageContainer';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { documentService } from '../../services/document.service';
import { sharingService } from '../../services/sharing.service';
import { DocumentMetadataResponse, DocumentPermissionRecord } from '../../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../../utils/format';

export function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [meta, setMeta] = useState<DocumentMetadataResponse | null>(null);
  const [permissions, setPermissions] = useState<DocumentPermissionRecord[]>([]);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDocument = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setTextContent(null);

    try {
      const metadata = await documentService.getMetadata(id);
      setMeta(metadata);

      const [blob, permList] = await Promise.all([
        documentService.viewBlob(id),
        metadata.accessLevel === 'OWNER'
          ? sharingService.listPermissions(id).catch(() => [])
          : Promise.resolve([]),
      ]);

      setPermissions(permList);

      if (metadata.document.mimeType === 'text/plain') {
        const text = await blob.text();
        setTextContent(text);
        setBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      } else {
        const url = URL.createObjectURL(blob);
        setBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to access this document'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDocument();
    return () => {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [loadDocument]);

  async function handleDownload() {
    if (!id || !meta) return;
    try {
      await documentService.triggerBrowserDownload(id, meta.document.originalFilename);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download Blocked',
        description: getApiErrorMessage(err, 'Backend denied download request'),
      });
    }
  }

  async function handleDelete() {
    if (!id || !meta) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(id);
      showToast({
        variant: 'info',
        title: 'Document Deleted',
        description: `${meta.document.originalFilename} removed from storage.`,
      });
      navigate('/documents');
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete Failed',
        description: getApiErrorMessage(err, 'Failed to delete document'),
      });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <PageContainer title="Secure Document Viewer">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-14 text-center text-sm text-slate-500">
          Verifying server authorization and streaming document...
        </div>
      </PageContainer>
    );
  }

  if (error || !meta) {
    return (
      <PageContainer title="Access Denied">
        <div className="mx-auto max-w-lg rounded-[12px] border border-red-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[10px] bg-red-50 text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#101C2C]">
            Document Unavailable or Access Revoked
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {error || 'You do not have active permission to view this document.'}
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-[8px] bg-[#101C2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17283D]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Command Center
          </Link>
        </div>
      </PageContainer>
    );
  }

  const { document: doc, accessLevel } = meta;
  const isOwner = accessLevel === 'OWNER';
  const canDownload = isOwner || accessLevel === 'DOWNLOAD';
  const activePerms = permissions.filter((p) => p.isActive);
  const historyPerms = permissions.filter((p) => !p.isActive);

  return (
    <PageContainer
      title={doc.originalFilename}
      subtitle={`Owner: ${doc.owner.name} (${doc.owner.email})`}
      actions={
        <>
          {canDownload && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Download className="h-4 w-4" />
              Download
            </button>
          )}
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#C0C7D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4 text-[#2563EB]" />
                Share
              </button>
              <Link
                to="/access"
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#C0C7D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
              >
                <KeyRound className="h-4 w-4" />
                Manage Access
              </Link>
              <Link
                to={`/documents/${doc.id}/audit`}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#C0C7D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
              >
                <History className="h-4 w-4" />
                Audit History
              </Link>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </>
          )}
        </>
      }
    >
      {accessLevel === 'VIEW' && (
        <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>VIEW-Only Access:</strong> The download control is hidden and the
          backend&apos;s download endpoint enforces HTTP 403 for this permission. Note that any
          content rendered on a screen can still be photographed or captured externally—TrustVault
          prevents application-level downloads, not physical/OS screen capture.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main preview panel */}
        <div className="lg:col-span-8 rounded-[12px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs">
          {doc.mimeType === 'application/pdf' && blobUrl ? (
            <iframe
              src={blobUrl}
              title={doc.originalFilename}
              className="h-[72vh] w-full rounded-[8px] border border-[#E2E8F0]"
            />
          ) : doc.mimeType.startsWith('image/') && blobUrl ? (
            <div className="flex justify-center rounded-[8px] bg-[#F4F6FA] p-4 border border-[#E2E8F0]">
              <img
                src={blobUrl}
                alt={doc.originalFilename}
                className="max-h-[72vh] rounded-[8px] object-contain"
              />
            </div>
          ) : doc.mimeType === 'text/plain' && textContent !== null ? (
            <pre className="max-h-[72vh] overflow-auto rounded-[8px] bg-[#101C2C] p-5 text-xs leading-relaxed text-[#E2E8F0] font-mono">
              {textContent}
            </pre>
          ) : (
            <div className="py-16 text-center">
              <FileWarning className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-[#101C2C]">
                Inline browser preview is unavailable for{' '}
                {formatFileTypeLabel(doc.mimeType, doc.originalFilename)} files
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {canDownload
                  ? 'Use the Download button above to open a copy locally.'
                  : 'Your VIEW-only permission does not allow downloading binary documents.'}
              </p>
            </div>
          )}
        </div>

        {/* Right-side security & metadata panel */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <FileIcon mimeType={doc.mimeType} />
                <h2 className="text-sm font-bold text-[#101C2C]">Document Metadata</h2>
              </div>
              <PermissionBadge level={accessLevel} />
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-semibold uppercase tracking-wider text-slate-400">Owner</dt>
                <dd className="mt-0.5 font-medium text-[#101C2C]">
                  {doc.owner.name} ({doc.owner.email})
                </dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-slate-400">
                  File Type / Size
                </dt>
                <dd className="mt-0.5 text-slate-700">
                  {formatFileTypeLabel(doc.mimeType, doc.originalFilename)} ·{' '}
                  {formatBytes(doc.fileSize)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-slate-400">
                  Uploaded Date
                </dt>
                <dd className="mt-0.5 text-slate-700">{formatDateTime(doc.createdAt)}</dd>
              </div>
              <div className="flex items-center gap-1.5 rounded-[8px] bg-[#F4F6FA] p-2.5 text-[11px] text-slate-600 border border-[#E2E8F0]">
                <Lock className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
                Streamed via backend endpoint (no public storage URL).
              </div>
            </dl>
          </div>

          {isOwner && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="text-sm font-bold text-[#101C2C]">
                  Active Permissions ({activePerms.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  Manage
                </button>
              </div>

              {activePerms.length === 0 ? (
                <p className="text-xs text-slate-500">Private — not shared with any users.</p>
              ) : (
                <ul className="space-y-2.5">
                  {activePerms.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#101C2C]">{p.recipient.name}</p>
                        <p className="truncate text-[11px] text-slate-500">{p.recipient.email}</p>
                      </div>
                      <PermissionBadge level={p.permissionLevel} />
                    </li>
                  ))}
                </ul>
              )}

              {historyPerms.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Revoked History ({historyPerms.length})
                  </p>
                  <ul className="space-y-1 text-[11px] text-slate-500">
                    {historyPerms.slice(0, 4).map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span className="truncate">{p.recipient.email}</span>
                        <span className="shrink-0">
                          {p.revokedAt ? formatDateTime(p.revokedAt) : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {shareOpen && (
        <ShareDocumentModal
          documentId={doc.id}
          documentName={doc.originalFilename}
          onClose={() => setShareOpen(false)}
          onChanged={loadDocument}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Confidential Document?"
        description={`"${doc.originalFilename}" will be deleted from storage and all active permissions revoked immediately.`}
        confirmLabel="Delete Document"
      />
    </PageContainer>
  );
}
