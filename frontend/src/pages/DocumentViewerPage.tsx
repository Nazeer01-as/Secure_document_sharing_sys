import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileWarning,
  History,
  Share2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { PermissionBadge } from '../components/PermissionBadge';
import { ShareDocumentModal } from '../components/ShareDocumentModal';
import { formatBytes, formatDateTime } from '../utils/format';

interface DocumentMetadataResponse {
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

export function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [meta, setMeta] = useState<DocumentMetadataResponse | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const loadDocument = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setTextContent(null);

    try {
      const metaRes = await apiClient.get<DocumentMetadataResponse>(`/api/documents/${id}`);
      setMeta(metaRes.data);

      const viewRes = await apiClient.get<Blob>(`/api/documents/${id}/view`, {
        responseType: 'blob',
      });

      const mime = metaRes.data.document.mimeType;
      if (mime === 'text/plain') {
        const text = await viewRes.data.text();
        setTextContent(text);
        setBlobUrl(null);
      } else {
        const url = URL.createObjectURL(viewRes.data);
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
    setError(null);
    try {
      const res = await apiClient.get<Blob>(`/api/documents/${id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = meta.document.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Download denied by server'));
    }
  }

  async function handleDelete() {
    if (!id || !meta) return;
    if (!window.confirm(`Permanently delete "${meta.document.originalFilename}"?`)) return;
    try {
      await apiClient.delete(`/api/documents/${id}`);
      navigate('/documents');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Delete failed'));
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Streaming authorized document from secure backend...
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Access Denied or Unavailable</h2>
        <p className="mt-2 text-sm text-slate-600">
          {error || 'You do not have permission to view this document.'}
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const { document: doc, accessLevel } = meta;
  const canDownload = accessLevel === 'OWNER' || accessLevel === 'DOWNLOAD';
  const isOwner = accessLevel === 'OWNER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="truncate text-xl font-bold text-slate-900">{doc.originalFilename}</h1>
            <PermissionBadge level={accessLevel} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Owner: {doc.owner.name} ({doc.owner.email}) · {formatBytes(doc.fileSize)} · Uploaded{' '}
            {formatDateTime(doc.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canDownload && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              Download
            </button>
          )}
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
              <Link
                to={`/documents/${doc.id}/audit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <History className="h-4 w-4" />
                Audit
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {accessLevel === 'VIEW' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          You have <strong>VIEW ONLY</strong> access. Downloading is disabled and blocked at the
          backend API.
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        {doc.mimeType === 'application/pdf' && blobUrl ? (
          <iframe
            src={blobUrl}
            title={doc.originalFilename}
            className="h-[72vh] w-full rounded-xl border border-slate-200"
          />
        ) : doc.mimeType.startsWith('image/') && blobUrl ? (
          <div className="flex justify-center bg-slate-950/5 rounded-xl p-4">
            <img
              src={blobUrl}
              alt={doc.originalFilename}
              className="max-h-[72vh] rounded-lg object-contain"
            />
          </div>
        ) : doc.mimeType === 'text/plain' && textContent !== null ? (
          <pre className="max-h-[72vh] overflow-auto rounded-xl bg-slate-950 p-5 text-xs leading-relaxed text-slate-100 font-mono">
            {textContent}
          </pre>
        ) : (
          <div className="py-16 text-center">
            <FileWarning className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Inline browser preview is unavailable for {doc.mimeType}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {canDownload
                ? 'Use the Download button above to open this document locally.'
                : 'Your VIEW-only permission does not permit downloading binary Word files.'}
            </p>
          </div>
        )}
      </div>

      {showShareModal && (
        <ShareDocumentModal
          documentId={doc.id}
          documentName={doc.originalFilename}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}
