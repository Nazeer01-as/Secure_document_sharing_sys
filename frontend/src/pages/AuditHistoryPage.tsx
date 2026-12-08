import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { ActionBadge } from '../components/ActionBadge';
import {
  AuditAction,
  AuditLogEntry,
  AuditVerificationResult,
  OwnedDocument,
  PaginationMeta,
} from '../types';
import { formatDateTime } from '../utils/format';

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

export function AuditHistoryPage() {
  const { id: documentIdParam } = useParams<{ id?: string }>();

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
  const [actionFilter, setActionFilter] = useState('');
  const [documentFilter, setDocumentFilter] = useState('');
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<AuditVerificationResult | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!documentIdParam) {
      apiClient
        .get<{ documents: OwnedDocument[] }>('/api/documents/owned?limit=100')
        .then((res) => setOwnedDocs(res.data.documents))
        .catch(() => undefined);
    }
  }, [documentIdParam]);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', '25');
        params.set('order', order);
        if (search.trim()) params.set('search', search.trim());
        if (actionFilter) params.set('action', actionFilter);
        if (!documentIdParam && documentFilter) params.set('documentId', documentFilter);

        const endpoint = documentIdParam
          ? `/api/documents/${documentIdParam}/audit?${params.toString()}`
          : `/api/audit/my-activity?${params.toString()}`;

        const res = await apiClient.get<{
          document?: { originalFilename: string };
          logs: AuditLogEntry[];
          pagination: PaginationMeta;
        }>(endpoint);

        setLogs(res.data.logs);
        setPagination(res.data.pagination);
        if (res.data.document) {
          setDocTitle(res.data.document.originalFilename);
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

  async function handleVerifyChain() {
    setVerifying(true);
    setError(null);
    try {
      const res = await apiClient.get<AuditVerificationResult>('/api/audit/verify');
      setVerifyResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Chain verification failed'));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {documentIdParam && (
            <Link
              to="/documents"
              className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to My Documents
            </Link>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {documentIdParam ? `Document Audit: ${docTitle || 'Loading...'}` : 'Audit History'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Append-only cryptographic trail of security events across your account and owned
            documents.
          </p>
        </div>

        <button
          type="button"
          onClick={handleVerifyChain}
          disabled={verifying}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1528] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4 text-blue-400" />
          {verifying ? 'Verifying Chain...' : 'Verify Hash Chain'}
        </button>
      </div>

      {verifyResult && (
        <div
          className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${
            verifyResult.valid
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {verifyResult.valid ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold">
              {verifyResult.valid
                ? `Hash chain intact (${verifyResult.verifiedEntries} / ${verifyResult.totalEntries} entries verified)`
                : `Tampering detected at sequence #${verifyResult.firstTamperedSequence}`}
            </p>
            {verifyResult.reason && <p className="text-xs mt-0.5">{verifyResult.reason}</p>}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor or document..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Actions</option>
          {AUDIT_ACTIONS.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>

        {!documentIdParam && (
          <select
            value={documentFilter}
            onChange={(e) => setDocumentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">All Owned Documents</option>
            {ownedDocs.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.originalFilename}
              </option>
            ))}
          </select>
        )}

        <select
          value={order}
          onChange={(e) => setOrder(e.target.value as 'desc' | 'asc')}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        >
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First (Chronological)</option>
        </select>
      </div>

      {/* Audit Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading audit logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No matching audit records.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Seq</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Actor</th>
                  <th className="px-4 py-3.5">Document</th>
                  <th className="px-4 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Entry Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                      #{entry.sequenceNum}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ActionBadge action={entry.action} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{entry.actor.name}</p>
                      <p className="text-xs text-slate-500">{entry.actor.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {entry.document ? (
                        <span>
                          {entry.document.originalFilename}
                          {entry.document.isDeleted && (
                            <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] text-rose-700">
                              deleted
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500">
                      {entry.entryHash.slice(0, 14)}…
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
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadLogs(pagination.page - 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadLogs(pagination.page + 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
