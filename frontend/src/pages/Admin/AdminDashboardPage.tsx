import { useCallback, useEffect, useState } from 'react';
import { Activity, FileText, Share2, Users } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { CardGridSkeleton, TableSkeleton } from '../../components/common/LoadingSkeleton';
import { MetricCard } from '../../components/dashboard/MetricCard';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import { AuditTable } from '../../components/security/AuditTable';
import { IntegrityStatus } from '../../components/security/IntegrityStatus';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { auditService } from '../../services/audit.service';
import {
  AdminStats,
  AdminUserRecord,
  AuditAction,
  AuditLogEntry,
  AuditVerificationResult,
  PaginationMeta,
} from '../../types';
import { formatDateShort } from '../../utils/format';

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
  const { showToast } = useToast();
  const [tab, setTab] = useState<'users' | 'audit'>('users');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [userPagination, setUserPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [userSearch, setUserSearch] = useState('');

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logPagination, setLogPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [auditSearch, setAuditSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyResult, setVerifyResult] = useState<AuditVerificationResult | null>(null);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const loadUsersAndStats = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const [adminRes, usersRes] = await Promise.all([
          auditService.getAdminAudit({ page: 1, limit: 25, search: auditSearch, action: actionFilter }),
          auditService.getAdminUsers(page, 25, userSearch),
        ]);
        setStats(adminRes.stats);
        setLogs(adminRes.logs);
        setLogPagination(adminRes.pagination);
        setUsers(usersRes.users);
        setUserPagination(usersRes.pagination);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load administrator data'));
      } finally {
        setLoading(false);
      }
    },
    [auditSearch, actionFilter, userSearch]
  );

  useEffect(() => {
    loadUsersAndStats(1);
  }, [loadUsersAndStats]);

  async function loadAuditPage(page: number) {
    setLoading(true);
    try {
      const res = await auditService.getAdminAudit({
        page,
        limit: 25,
        search: auditSearch,
        action: actionFilter,
      });
      setStats(res.stats);
      setLogs(res.logs);
      setLogPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load audit logs'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    setVerifying(true);
    try {
      const res = await auditService.verifyIntegrity();
      setVerifyResult(res);
      setVerifiedAt(new Date().toISOString());
      showToast({
        variant: res.valid ? 'success' : 'error',
        title: res.valid ? 'Global Audit Chain Verified' : 'Integrity Check Failed',
        description: res.valid
          ? `${res.verifiedEntries} global entries verified.`
          : res.reason ?? 'Hash mismatch detected.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Verification Failed',
        description: getApiErrorMessage(err, 'Unable to verify audit chain'),
      });
    } finally {
      setVerifying(false);
    }
  }

  return (
    <PageContainer
      title="Administrator Console"
      subtitle="Protected by server-side ADMIN role verification. Monitor registered users and global security events."
    >
      {error && <ErrorState message={error} onRetry={() => loadUsersAndStats(1)} />}

      {loading && !stats ? (
        <CardGridSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Registered Users"
            value={stats?.totalUsers ?? '—'}
            description="Verified accounts in PostgreSQL"
            icon={Users}
            accent="navy"
          />
          <MetricCard
            label="Active Documents"
            value={stats?.totalDocuments ?? '—'}
            description="Private & shared files stored"
            icon={FileText}
            accent="blue"
          />
          <MetricCard
            label="Active Shares"
            value={stats?.totalActiveShares ?? '—'}
            description="Current active recipient grants"
            icon={Share2}
            accent="green"
          />
          <MetricCard
            label="Security Events"
            value={stats?.totalAuditLogs ?? '—'}
            description="Total append-only audit records"
            icon={Activity}
            accent="info"
          />
        </div>
      )}

      <IntegrityStatus
        result={verifyResult}
        verifiedAt={verifiedAt}
        verifying={verifying}
        onVerify={handleVerify}
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
            tab === 'users'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-slate-500 hover:text-[#101C2C]'
          }`}
        >
          User Management ({userPagination.total})
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
            tab === 'audit'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-slate-500 hover:text-[#101C2C]'
          }`}
        >
          Global Security Events ({logPagination.total})
        </button>
      </div>

      {tab === 'users' ? (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs max-w-md">
            <SearchInput
              value={userSearch}
              onChange={setUserSearch}
              placeholder="Search users by name or email..."
              ariaLabel="Search registered users"
            />
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
            {loading ? (
              <TableSkeleton rows={5} />
            ) : users.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No users matched"
                description="Try clearing the search query."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
                  <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">User Name</th>
                      <th className="px-4 py-3.5">Email</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-4 py-3.5">Registration Date</th>
                      <th className="px-4 py-3.5">Owned Docs</th>
                      <th className="px-5 py-3.5 text-right">Session Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] bg-white">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3.5 text-xs font-semibold text-[#101C2C]">
                          {u.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">{u.email}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${
                              u.role === 'ADMIN'
                                ? 'bg-[#101C2C] text-white'
                                : 'bg-[#DBEAFE] text-[#1D4ED8]'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateShort(u.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700 tabular-nums">
                          {u.documentCount}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {u.activeSessions > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-[6px] bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                              Active ({u.activeSessions})
                            </span>
                          ) : (
                            <span className="inline-flex rounded-[6px] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              Inactive
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2">
            <SearchInput
              value={auditSearch}
              onChange={setAuditSearch}
              placeholder="Filter by actor or document..."
              ariaLabel="Search global audit events"
            />
            <Select
              aria-label="Filter global audit by action"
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
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
            {loading ? <TableSkeleton rows={6} /> : <AuditTable logs={logs} />}
          </div>

          {logPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {logPagination.page} of {logPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={logPagination.page <= 1}
                  onClick={() => loadAuditPage(logPagination.page - 1)}
                  className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={logPagination.page >= logPagination.totalPages}
                  onClick={() => loadAuditPage(logPagination.page + 1)}
                  className="rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-1.5 font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
