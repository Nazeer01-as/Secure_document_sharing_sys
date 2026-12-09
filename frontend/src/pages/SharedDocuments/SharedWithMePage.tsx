import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Info, Share2 } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { Modal } from '../../components/common/Modal';
import { FileIcon } from '../../components/documents/FileIcon';
import { PermissionBadge } from '../../components/documents/PermissionBadge';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { documentService } from '../../services/document.service';
import { PaginationMeta, SharedDocumentItem } from '../../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../../utils/format';

export function SharedWithMePage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<SharedDocumentItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [permFilter, setPermFilter] = useState<'ALL' | 'VIEW' | 'DOWNLOAD'>('ALL');
  const [infoItem, setInfoItem] = useState<SharedDocumentItem | null>(null);

  const loadShared = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const data = await documentService.listShared(page, 20);
      setItems(data.documents);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load shared documents'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShared(1);
  }, [loadShared]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (permFilter !== 'ALL' && item.permissionLevel !== permFilter) return false;
      if (
        q &&
        !item.document.originalFilename.toLowerCase().includes(q) &&
        !item.owner.name.toLowerCase().includes(q) &&
        !item.owner.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, permFilter]);

  async function handleDownload(item: SharedDocumentItem) {
    try {
      await documentService.triggerBrowserDownload(
        item.document.id,
        item.document.originalFilename
      );
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Access Denied or Unavailable',
        description: getApiErrorMessage(err, 'Download denied by backend authorization'),
      });
      await loadShared(pagination.page);
    }
  }

  return (
    <PageContainer
      title="Shared With Me"
      subtitle="Documents shared with your account. The backend verifies your active permission on every request."
    >
      {error && <ErrorState message={error} onRetry={() => loadShared(pagination.page)} />}

      <div className="grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search document or owner..."
          ariaLabel="Search shared documents"
        />
        <Select
          aria-label="Filter by permission level"
          value={permFilter}
          onChange={(e) => setPermFilter(e.target.value as 'ALL' | 'VIEW' | 'DOWNLOAD')}
        >
          <option value="ALL">All Permissions</option>
          <option value="VIEW">VIEW Only</option>
          <option value="DOWNLOAD">DOWNLOAD</option>
        </Select>
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
          <TableSkeleton rows={5} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="No shared documents available"
          description="Documents explicitly shared with your email address will appear here."
        />
      ) : (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
              <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Permission</th>
                  <th className="px-4 py-3.5">Shared Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {filtered.map((item) => (
                  <tr key={item.permissionId} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA]">
                          <FileIcon mimeType={item.document.mimeType} />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/documents/${item.document.id}`}
                            className="block truncate max-w-[220px] text-sm font-semibold text-[#101C2C] hover:text-[#2563EB]"
                          >
                            {item.document.originalFilename}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {formatFileTypeLabel(
                              item.document.mimeType,
                              item.document.originalFilename
                            )}{' '}
                            · {formatBytes(item.document.fileSize)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-[#101C2C]">{item.owner.name}</p>
                      <p className="text-[11px] text-slate-500">{item.owner.email}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <PermissionBadge level={item.permissionLevel} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(item.sharedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInfoItem(item)}
                          title="Sharing Details"
                          aria-label="Sharing Details"
                          className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 hover:text-[#101C2C]"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/documents/${item.document.id}`}
                          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#2563EB]" />
                          Open Document
                        </Link>
                        {item.permissionLevel === 'DOWNLOAD' && (
                          <button
                            type="button"
                            onClick={() => handleDownload(item)}
                            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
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
        </div>
      )}

      <Modal
        open={Boolean(infoItem)}
        onClose={() => setInfoItem(null)}
        title="Sharing Information"
        maxWidthClass="max-w-md"
      >
        {infoItem && (
          <dl className="space-y-3 text-xs">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-500">Document</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#101C2C]">
                {infoItem.document.originalFilename}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-500">Shared By</dt>
              <dd className="mt-0.5 text-slate-700">
                {infoItem.owner.name} ({infoItem.owner.email})
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-500">Permission</dt>
              <dd className="mt-1">
                <PermissionBadge level={infoItem.permissionLevel} />
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-500">
                Granted Date
              </dt>
              <dd className="mt-0.5 text-slate-700">{formatDateTime(infoItem.sharedAt)}</dd>
            </div>
            <p className="rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] p-3 text-slate-600 leading-relaxed">
              {infoItem.permissionLevel === 'VIEW'
                ? 'Your VIEW permission allows inline viewing only. Calling the download endpoint directly is rejected by the backend (HTTP 403).'
                : 'Your DOWNLOAD permission authorizes both inline viewing and file downloads.'}
            </p>
          </dl>
        )}
      </Modal>
    </PageContainer>
  );
}
