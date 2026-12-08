import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Eye,
  FileText,
  History,
  Lock,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { ShareDocumentModal } from '../components/ShareDocumentModal';
import { OwnedDocument, PaginationMeta } from '../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../utils/format';

export function MyDocumentsPage() {
  const [documents, setDocuments] = useState<OwnedDocument[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<OwnedDocument | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{
        documents: OwnedDocument[];
        pagination: PaginationMeta;
      }>(`/api/documents/owned?page=${page}&limit=20`);
      setDocuments(res.data.documents);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load owned documents'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments(1);
  }, [loadDocuments]);

  async function handleDownload(doc: OwnedDocument) {
    try {
      const res = await apiClient.get<Blob>(`/api/documents/${doc.id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Download failed'));
    }
  }

  async function handleDelete(doc: OwnedDocument) {
    if (
      !window.confirm(
        `Delete "${doc.originalFilename}"? The file will be permanently removed from storage and all active shares revoked.`
      )
    ) {
      return;
    }

    setDeletingId(doc.id);
    setError(null);
    try {
      await apiClient.delete(`/api/documents/${doc.id}`);
      await loadDocuments(pagination.page);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete document'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Documents I Own</h1>
          <p className="mt-1 text-sm text-slate-500">
            All uploads are private by default until you explicitly grant access.
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading your documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No documents yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Upload a confidential document to store it securely in TrustVault.
            </p>
            <Link
              to="/upload"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Upload className="h-4 w-4" />
              Upload Document
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Document</th>
                  <th className="px-4 py-3.5">Type / Size</th>
                  <th className="px-4 py-3.5">Uploaded</th>
                  <th className="px-4 py-3.5">Sharing Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {doc.originalFilename}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {formatFileTypeLabel(doc.mimeType, doc.originalFilename)}
                      </span>{' '}
                      <span className="text-xs text-slate-500 ml-1">
                        {formatBytes(doc.fileSize)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(doc.createdAt)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {doc.activeShareCount === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          <Lock className="h-3 w-3" />
                          Private
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShareTarget(doc)}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/20 hover:bg-blue-100"
                        >
                          <Share2 className="h-3 w-3" />
                          Shared with {doc.activeShareCount}
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="View Document"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShareTarget(doc)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          Share / Revoke
                        </button>
                        <Link
                          to={`/documents/${doc.id}/audit`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Audit History"
                        >
                          <History className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === doc.id}
                          onClick={() => handleDelete(doc)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          title="Delete Document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadDocuments(pagination.page - 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadDocuments(pagination.page + 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {shareTarget && (
        <ShareDocumentModal
          documentId={shareTarget.id}
          documentName={shareTarget.originalFilename}
          onClose={() => setShareTarget(null)}
          onChanged={() => loadDocuments(pagination.page)}
        />
      )}
    </div>
  );
}
