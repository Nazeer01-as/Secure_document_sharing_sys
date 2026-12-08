import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Share2 } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { PermissionBadge } from '../components/PermissionBadge';
import { PaginationMeta, SharedDocumentItem } from '../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../utils/format';

export function SharedWithMePage() {
  const [items, setItems] = useState<SharedDocumentItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShared = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{
        documents: SharedDocumentItem[];
        pagination: PaginationMeta;
      }>(`/api/documents/shared?page=${page}&limit=20`);
      setItems(res.data.documents);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load shared documents'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShared(1);
  }, [loadShared]);

  async function handleDownload(item: SharedDocumentItem) {
    setError(null);
    try {
      const res = await apiClient.get<Blob>(`/api/documents/${item.document.id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.document.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Download denied or failed'));
      await loadShared(pagination.page);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shared With Me</h1>
        <p className="mt-1 text-sm text-slate-500">
          Documents shared with your account. Every view and download is verified live against your
          active permission.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading shared documents...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Share2 className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No shared documents</h3>
            <p className="mt-1 text-sm text-slate-500">
              Documents shared with your email address will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Document</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Permission</th>
                  <th className="px-4 py-3.5">Shared Date</th>
                  <th className="px-6 py-3.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.permissionId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <Link
                        to={`/documents/${item.document.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {item.document.originalFilename}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatFileTypeLabel(
                          item.document.mimeType,
                          item.document.originalFilename
                        )}{' '}
                        · {formatBytes(item.document.fileSize)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-slate-900">{item.owner.name}</p>
                      <p className="text-xs text-slate-500">{item.owner.email}</p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <PermissionBadge level={item.permissionLevel} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(item.sharedAt)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/documents/${item.document.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        {item.permissionLevel === 'DOWNLOAD' && (
                          <button
                            type="button"
                            onClick={() => handleDownload(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
