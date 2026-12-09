import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, History, List, Clock } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { Input } from '../../components/forms/Input';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import { AuditTable } from '../../components/security/AuditTable';
import { AuditTimeline } from '../../components/security/AuditTimeline';
import { IntegrityStatus } from '../../components/security/IntegrityStatus';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { auditService } from '../../services/audit.service';
import { documentService } from '../../services/document.service';
import {
  AuditAction,
  AuditLogEntry,
  AuditVerificationResult,
  OwnedDocument,
  PaginationMeta,
} from '../../types';

const AUDIT_ACTIONS: AuditAction[] = [
  'REGISTER',
  'LOGIN',
  'LOGOUT',
  'UPLOAD',
  'SHARE',
  'REVOKE',
  'VIEW',
  'DOWNLOAD',
  'DELETE',
];

export function AuditTrailPage() {
  const { id: documentIdParam } = useParams<{ id?: string }>();
  const { showToast } = useToast();

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [ownedDocs, setOwnedDocs] = useState<OwnedDocument[]>([]);
  const [docTitle, setDocTitle] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('');
  const [documentFilter, setDocumentFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyResult, setVerifyResult] = useState<AuditVerificationResult | null>(null);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!documentIdParam) {
      documentService
        .listOwned(1, 100)
        .then((res) => setOwnedDocs(res.documents))
        .catch(() => undefined);
    }
  }, [documentIdParam]);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page,
          limit: 25,
          order,
          search,
          action: actionFilter,
          documentId: !documentIdParam && documentFilter ? documentFilter : undefined,
        };

        if (documentIdParam) {
          const data = await auditService.getDocumentAudit(documentIdParam, params);
          setLogs(data.logs);
          setPagination(data.pagination);
          setDocTitle(data.document.originalFilename);
        } else {
          const data = await auditService.getMyActivity(params);
          setLogs(data.logs);
          setPagination(data.pagination);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load audit records'));
      } finally {
        setLoading(false);
      }
    },
    [documentIdParam, search, actionFilter, documentFilter, order]
  );

  useEffect(() => {
    loadLogs(1);
  }, [loadLogs]);

  async function handleVerify() {
    setVerifying(true);
    try {
      const result = await auditService.verifyIntegrity();
      setVerifyResult(result);
      setVerifiedAt(new Date().toISOString());
      showToast({
        variant: result.valid ? 'success' : 'error',
        title: result.valid ? 'Audit Trail Verified' : 'Hash-Chain Mismatch Detected',
        description: result.valid
          ? `${result.verifiedEntries} entries checked from genesis.`
          : result.reason ?? 'Tampering detected.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Verification Error',
        description: getApiErrorMessage(err, 'Could not verify audit chain'),
      });
    } finally {
      setVerifying(false);
    }
  }

  const visibleLogs = useMemo(() => {
    if (!dateFilter) return logs;
    return logs.filter((entry) => {
      const entryDate = new Date(entry.timestamp).toISOString().slice(0, 10);
      return entryDate === dateFilter;
    });
  }, [logs, dateFilter]);

  const uploadCount = visibleLogs.filter((l) => l.action === 'UPLOAD').length;
  const shareCount = visibleLogs.filter((l) => l.action === 'SHARE').length;
  const revokeCount = visibleLogs.filter((l) => l.action === 'REVOKE').length;
  const accessCount = visibleLogs.filter(
    (l) => l.action === 'VIEW' || l.action === 'DOWNLOAD'
  ).length;

  return (
    <PageContainer
      title={documentIdParam ? `Document Audit: ${docTitle || 'Loading...'}` : 'Audit & Activity Trail'}
      subtitle="Complete visibility into security-relevant document activities. Read-only and tamper-evident."
      actions={
        documentIdParam ? (
          <Link
            to="/documents"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#C0C7D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Documents
          </Link>
        ) : undefined
      }
    >
      {/* Top Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Events
          </p>
          <p className="mt-1 text-2xl font-bold text-[#101C2C] tabular-nums">
            {pagination.total}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Uploads (Page)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#0284C7] tabular-nums">{uploadCount}</p>
        </div>
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Shares (Page)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">{shareCount}</p>
        </div>
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Revocations (Page)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#D97706] tabular-nums">{revokeCount}</p>
        </div>
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Views &amp; Downloads
          </p>
          <p className="mt-1 text-2xl font-bold text-[#2563EB] tabular-nums">{accessCount}</p>
        </div>
      </div>

      {/* Audit Integrity Panel */}
      <IntegrityStatus
        result={verifyResult}
        verifiedAt={verifiedAt}
        verifying={verifying}
        onVerify={handleVerify}
      />

      {error && <ErrorState message={error} onRetry={() => loadLogs(pagination.page)} />}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search actor or document..."
            ariaLabel="Search audit logs"
          />

          <Select
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AuditAction | '')}
          >
            <option value="">All Actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>

          {!documentIdParam && (
            <Select
              aria-label="Filter by owned document"
              value={documentFilter}
              onChange={(e) => setDocumentFilter(e.target.value)}
            >
              <option value="">All Documents</option>
              {ownedDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.originalFilename}
                </option>
              ))}
            </Select>
          )}

          <Input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          <Select
            aria-label="Sort chronological order"
            value={order}
            onChange={(e) => setOrder(e.target.value as 'desc' | 'asc')}
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </Select>
        </div>

        <div className="flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] p-1 shrink-0 self-end lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`rounded-[6px] px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 ${
              viewMode === 'table'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-slate-500 hover:text-[#101C2C]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            aria-label="Timeline view"
            className={`rounded-[6px] px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 ${
              viewMode === 'timeline'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-slate-500 hover:text-[#101C2C]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Timeline
          </button>
        </div>
      </div>

      {/* Audit Records */}
      {loading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
          <TableSkeleton rows={6} />
        </div>
      ) : visibleLogs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No matching audit entries"
          description="Try clearing your search, date, or action filter."
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <AuditTable logs={visibleLogs} />
        </div>
      ) : (
        <AuditTimeline logs={visibleLogs} />
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total entries)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadLogs(pagination.page - 1)}
              className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadLogs(pagination.page + 1)}
              className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
