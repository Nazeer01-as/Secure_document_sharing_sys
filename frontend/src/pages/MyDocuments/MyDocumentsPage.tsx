import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, LayoutGrid, List, Upload } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { DocumentCard } from '../../components/documents/DocumentCard';
import { DocumentTable } from '../../components/documents/DocumentTable';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { documentService } from '../../services/document.service';
import { OwnedDocument, PaginationMeta } from '../../types';

export function MyDocumentsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [documents, setDocuments] = useState<OwnedDocument[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<'all' | 'private' | 'shared'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name' | 'size'>('newest');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [shareTarget, setShareTarget] = useState<OwnedDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OwnedDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDocuments = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const data = await documentService.listOwned(page, 20);
      setDocuments(data.documents);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load owned documents'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments(1);
  }, [loadDocuments]);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setSearch(q);
  }, [searchParams]);

  function handleSearchChange(val: string) {
    setSearch(val);
    if (val.trim()) {
      setSearchParams({ q: val.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = documents.filter((doc) => {
      if (q && !doc.originalFilename.toLowerCase().includes(q)) return false;
      if (statusFilter === 'private' && doc.activeShareCount > 0) return false;
      if (statusFilter === 'shared' && doc.activeShareCount === 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'name') {
        return a.originalFilename.localeCompare(b.originalFilename);
      }
      if (sortBy === 'size') {
        return b.fileSize - a.fileSize;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [documents, search, statusFilter, sortBy]);

  async function handleDownload(doc: OwnedDocument) {
    try {
      await documentService.triggerBrowserDownload(doc.id, doc.originalFilename);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download Failed',
        description: getApiErrorMessage(err, 'Unable to download document'),
      });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.id);
      showToast({
        variant: 'info',
        title: 'Document Deleted',
        description: `${deleteTarget.originalFilename} purged from storage and shares revoked.`,
      });
      setDeleteTarget(null);
      await loadDocuments(pagination.page);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete Failed',
        description: getApiErrorMessage(err, 'Unable to delete document'),
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageContainer
      title="My Documents"
      subtitle="Manage your confidential documents and control who can access them."
      actions={
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8]"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </Link>
      }
    >
      {error && <ErrorState message={error} onRetry={() => loadDocuments(pagination.page)} />}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by document name..."
            ariaLabel="Search owned documents"
          />
          <Select
            aria-label="Filter by sharing status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'private' | 'shared')}
          >
            <option value="all">All Statuses</option>
            <option value="private">Private Only</option>
            <option value="shared">Shared Only</option>
          </Select>
          <Select
            aria-label="Sort documents"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'newest' | 'oldest' | 'name' | 'size')
            }
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="size">Sort: Largest Size</option>
          </Select>
        </div>

        <div className="flex items-center justify-end gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] p-1 shrink-0 self-end lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={`rounded-[6px] p-1.5 transition ${
              viewMode === 'list'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-slate-500 hover:text-[#101C2C]'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`rounded-[6px] p-1.5 transition ${
              viewMode === 'grid'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-slate-500 hover:text-[#101C2C]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
          <TableSkeleton rows={6} />
        </div>
      ) : filteredDocs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
          description={
            documents.length === 0
              ? 'Uploaded documents remain private by default until you explicitly grant access.'
              : 'Try clearing your search query or status filter.'
          }
          action={
            documents.length === 0 ? (
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Upload className="h-4 w-4" />
                Upload Your First Document
              </Link>
            ) : undefined
          }
        />
      ) : viewMode === 'list' ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <DocumentTable
            documents={filteredDocs}
            onShare={(doc) => setShareTarget(doc)}
            onDownload={handleDownload}
            onDelete={(doc) => setDeleteTarget(doc)}
            deletingId={deleting ? deleteTarget?.id : null}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              onShare={(d) => setShareTarget(d)}
              onDownload={handleDownload}
              onDelete={(d) => setDeleteTarget(d)}
            />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} documents)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadDocuments(pagination.page - 1)}
              className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadDocuments(pagination.page + 1)}
              className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Confidential Document?"
        description={`"${deleteTarget?.originalFilename ?? ''}" will be permanently removed from private storage and all active recipient permissions will be revoked immediately. Audit records are preserved.`}
        confirmLabel="Delete Document"
      />
    </PageContainer>
  );
}
