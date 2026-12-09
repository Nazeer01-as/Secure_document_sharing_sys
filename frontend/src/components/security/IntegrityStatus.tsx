import { CheckCircle2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { AuditVerificationResult } from '../../types';
import { formatDateTime } from '../../utils/format';

interface IntegrityStatusProps {
  result: AuditVerificationResult | null;
  verifiedAt: string | null;
  verifying: boolean;
  onVerify: () => void;
}

export function IntegrityStatus({
  result,
  verifiedAt,
  verifying,
  onVerify,
}: IntegrityStatusProps) {
  const statusLabel = !result
    ? 'Not Yet Verified'
    : result.valid
      ? 'Verified'
      : 'Verification Failed';

  const badgeClass = !result
    ? 'bg-slate-100 text-slate-700 ring-slate-300'
    : result.valid
      ? 'bg-green-50 text-[#16A34A] ring-green-600/20'
      : 'bg-red-50 text-[#DC2626] ring-red-600/20';

  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
              !result
                ? 'bg-[#F4F6FA] text-slate-500 border border-[#E2E8F0]'
                : result.valid
                  ? 'bg-green-50 text-[#16A34A]'
                  : 'bg-red-50 text-[#DC2626]'
            }`}
          >
            {!result ? (
              <Clock className="h-5 w-5" />
            ) : result.valid ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-sm font-bold text-[#101C2C]">Audit Integrity Panel</h2>
              <span
                className={`inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${badgeClass}`}
              >
                {statusLabel}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-600">
              {!result
                ? 'Run live SHA-256 hash-chain verification against the PostgreSQL audit ledger.'
                : result.valid
                  ? `All ${result.verifiedEntries} of ${result.totalEntries} audit records verified intact from genesis.`
                  : `Hash-chain tampering detected at sequence #${result.firstTamperedSequence}: ${result.reason}`}
            </p>

            {verifiedAt && (
              <p className="mt-1 text-[11px] text-slate-400">
                Last checked: {formatDateTime(verifiedAt)}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onVerify}
          disabled={verifying}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#101C2C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#17283D] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`} />
          {verifying ? 'Verifying Chain...' : 'Run Integrity Verification'}
        </button>
      </div>
    </div>
  );
}
