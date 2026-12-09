import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { AuditLogEntry, SecuritySeverity } from '../../types';
import { formatActionLabel, formatDateTime, getActionSeverity } from '../../utils/format';
import { ActionBadge } from './ActionBadge';

const SEVERITY_META: Record<
  SecuritySeverity,
  { label: string; pill: string; icon: typeof Info }
> = {
  info: {
    label: 'Informational',
    pill: 'bg-sky-50 text-[#0284C7] ring-sky-600/20',
    icon: Info,
  },
  warning: {
    label: 'Warning',
    pill: 'bg-amber-50 text-[#D97706] ring-amber-600/20',
    icon: AlertTriangle,
  },
  critical: {
    label: 'Critical',
    pill: 'bg-red-50 text-[#DC2626] ring-red-600/20',
    icon: ShieldAlert,
  },
};

export function SecurityEventCard({
  entry,
  overrideSeverity,
}: {
  entry: AuditLogEntry;
  overrideSeverity?: SecuritySeverity;
}) {
  const severity = overrideSeverity ?? getActionSeverity(entry.action);
  const meta = SEVERITY_META[severity];
  const Icon = meta.icon;

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3 min-w-0">
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-semibold ring-1 ring-inset ${meta.pill}`}
        >
          <Icon className="h-3.5 w-3.5" />
          {meta.label}
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <ActionBadge action={entry.action} />
            <span className="text-sm font-semibold text-[#101C2C]">
              {formatActionLabel(entry.action)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 truncate">
            Actor: <span className="font-medium text-[#101C2C]">{entry.actor.name}</span> (
            {entry.actor.email})
            {entry.document && (
              <>
                {' · '}Document:{' '}
                <span className="font-medium text-[#101C2C]">
                  {entry.document.originalFilename}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="text-left sm:text-right shrink-0">
        <p className="text-xs font-medium text-slate-600">{formatDateTime(entry.timestamp)}</p>
        <p className="font-mono text-[11px] text-slate-400">Seq #{entry.sequenceNum}</p>
      </div>
    </div>
  );
}
