import { CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AuditVerificationResult } from '../../types';
import { formatDateTime } from '../../utils/format';

interface SecurityStatusCardProps {
  activePermissions: number;
  recentRevocations: number;
  recentViews: number;
  recentDownloads: number;
  verification: AuditVerificationResult | null;
  verifiedAt: string | null;
  verifying: boolean;
  onVerify: () => void;
}

export function SecurityStatusCard({
  activePermissions,
  recentRevocations,
  recentViews,
  recentDownloads,
  verification,
  verifiedAt,
  verifying,
  onVerify,
}: SecurityStatusCardProps) {
  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] bg-[#101C2C] px-6 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
          <div>
            <h2 className="text-sm font-semibold">Security Overview</h2>
            <p className="text-xs text-[#C0C7D1]">
              Live metrics computed from PostgreSQL permissions and audit records
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onVerify}
          disabled={verifying}
          className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`} />
          {verifying ? 'Verifying Chain...' : 'Verify Audit Integrity'}
        </button>
      </div>

      <div className="grid divide-y divide-[#E2E8F0] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-5">
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active Shares
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#101C2C] tabular-nums">
            {activePermissions}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Active recipient grants</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Revocations
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#D97706] tabular-nums">
            {recentRevocations}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">In recent activity window</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Views
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#0284C7] tabular-nums">
            {recentViews}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Authorized inline views</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Downloads
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#101C2C] tabular-nums">
            {recentDownloads}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Verified file exports</p>
        </div>

        <div className="p-4 bg-[#F4F6FA]/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Hash-Chain Integrity
          </p>
          {!verification ? (
            <p className="mt-1.5 text-xs font-semibold text-slate-600">
              Not Yet Verified
            </p>
          ) : verification.valid ? (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Verified ({verification.verifiedEntries} entries)</span>
            </div>
          ) : (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Failed at #{verification.firstTamperedSequence}</span>
            </div>
          )}
          <p className="text-[11px] text-slate-500 mt-0.5">
            {verifiedAt ? `Checked ${formatDateTime(verifiedAt)}` : 'Run check to verify chain'}
          </p>
        </div>
      </div>
    </div>
  );
}
