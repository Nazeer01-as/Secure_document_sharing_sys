import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  History,
  Share2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { ActionBadge } from '../components/ActionBadge';
import { useAuth } from '../context/AuthContext';
import { AuditLogEntry, OwnedDocument, PaginationMeta, SharedDocumentItem } from '../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const [ownedDocs, setOwnedDocs] = useState<OwnedDocument[]>([]);
  const [ownedTotal, setOwnedTotal] = useState(0);
  const [sharedTotal, setSharedTotal] = useState(0);
  const [recentActivity, setRecentActivity] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const [ownedRes, sharedRes, activityRes] = await Promise.all([
          apiClient.get<{ documents: OwnedDocument[]; pagination: PaginationMeta }>(
            '/api/documents/owned?limit=50'
          ),
          apiClient.get<{ documents: SharedDocumentItem[]; pagination: PaginationMeta }>(
            '/api/documents/shared?limit=5'
          ),
          apiClient.get<{ logs: AuditLogEntry[] }>('/api/audit/my-activity?limit=6'),
        ]);

        if (!active) return;
        setOwnedDocs(ownedRes.data.documents);
        setOwnedTotal(ownedRes.data.pagination.total);
        setSharedTotal(sharedRes.data.pagination.total);
        setRecentActivity(activityRes.data.logs);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const sharedWithOthersCount = ownedDocs.filter((d) => d.activeShareCount > 0).length;
  const recentUploads = ownedDocs.slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your private vault, shared permissions, and tamper-evident activity.
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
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

      {/* Stat Cards */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Documents Owned
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '—' : ownedTotal}</p>
          <Link
            to="/documents"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage documents <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shared With Others
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Share2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : sharedWithOthersCount}
          </p>
          <p className="mt-3 text-xs text-slate-500">Owned documents with active recipients</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shared With Me
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '—' : sharedTotal}</p>
          <Link
            to="/shared"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View shared vault <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Uploads */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Uploads</h2>
            <Link to="/documents" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading uploads...</div>
          ) : recentUploads.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No documents uploaded yet.{' '}
              <Link to="/upload" className="font-semibold text-blue-600">
                Upload your first file
              </Link>
              .
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentUploads.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <div className="min-w-0">
                    <Link
                      to={`/documents/${doc.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-blue-600"
                    >
                      {doc.originalFilename}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatFileTypeLabel(doc.mimeType, doc.originalFilename)} ·{' '}
                      {formatBytes(doc.fileSize)} · {formatDateTime(doc.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      doc.activeShareCount > 0
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {doc.activeShareCount > 0
                      ? `Shared (${doc.activeShareCount})`
                      : 'Private'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-semibold text-slate-900">Recent Audit Activity</h2>
            </div>
            <Link to="/audit" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
              Full log
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading activity...</div>
          ) : recentActivity.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No audit records yet.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivity.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ActionBadge action={log.action} />
                      <span className="truncate text-sm font-medium text-slate-800">
                        {log.document?.originalFilename || log.actor.email}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Actor: {log.actor.name} · {formatDateTime(log.timestamp)}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    #{log.sequenceNum}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
