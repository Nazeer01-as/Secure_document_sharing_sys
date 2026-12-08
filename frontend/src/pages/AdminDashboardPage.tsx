import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  History,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { ActionBadge } from '../components/ActionBadge';
import {
  AuditAction,
  AuditLogEntry,
  AuditVerificationResult,
  PaginationMeta,
} from '../types';
import { formatDateTime } from '../utils/format';

interface AdminStats {
  totalUsers: number;
  totalDocuments: number;
  totalActiveShares: number;
  totalAuditLogs: number;
}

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

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<AuditVerificationResult | null>(null);

  const loadAdminAudit = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', '25');
        if (search.trim()) params.set('search', search.trim());
        if (actionFilter) params.set('action', actionFilter);

        const res = await apiClient.get<{
          stats: AdminStats;
          logs: AuditLogEntry[];
          pagination: PaginationMeta;
        }>(`/api/audit/admin?${params.toString()}`);

        setStats(res.data.stats);
        setLogs(res.data.logs);
        setPagination(res.data.pagination);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load admin audit console'));
      } finally {
        setLoading(false);
      }
    },
    [search, actionFilter]
  );

  useEffect(() => {
    loadAdminAudit(1);
  }, [loadAdminAudit]);

  async function handleVerify() {
    try {
      const res = await apiClient.get<AuditVerificationResult>('/api/audit/verify');
      setVerifyResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Verification failed'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Administrator Security Console
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            System-wide metrics and global append-only audit trail inspection.
          </p>
        </div>

        <button
          type="button"
          onClick={handleVerify}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1528] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <ShieldCheck className="h-4 w-4 text-blue-400" />
          Verify Global Hash Chain
        </button>
      </div>

      {verifyResult && (
        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
            verifyResult.valid
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {verifyResult.valid ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-rose-600" />
          )}
          <span className="font-semibold">
            {verifyResult.valid
              ? `All ${verifyResult.verifiedEntries} global audit entries verified intact.`
              : `Tampering detected at sequence #${verifyResult.firstTamperedSequence}: ${verifyResult.reason}`}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Users <Users className="h-4 w-4 text-slate-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats?.totalUsers ?? '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Active Documents <FileText className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats?.totalDocuments ?? '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Active Shares <Share2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats?.totalActiveShares ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Audit Entries <History className="h-4 w-4 text-slate-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats?.totalAuditLogs ?? '—'}</p>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by user or filename..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Actions</option>
          {AUDIT_ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading global logs...</div>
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
                  <th className="px-4 py-3.5">Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      #{entry.sequenceNum}
                    </td>
                    <td className="px-4 py-3">
                      <ActionBadge action={entry.action} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{entry.actor.name}</p>
                      <p className="text-xs text-slate-500">{entry.actor.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {entry.document?.originalFilename || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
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
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadAdminAudit(pagination.page - 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadAdminAudit(pagination.page + 1)}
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
