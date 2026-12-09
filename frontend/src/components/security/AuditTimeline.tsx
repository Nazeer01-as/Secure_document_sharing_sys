import { AuditLogEntry } from '../../types';
import { formatActionLabel, formatDateTime } from '../../utils/format';
import { ActionBadge } from './ActionBadge';

export function AuditTimeline({ logs }: { logs: AuditLogEntry[] }) {
  return (
    <ol className="relative border-l border-[#C0C7D1] ml-4 space-y-5 py-2">
      {logs.map((entry) => (
        <li key={entry.id} className="ml-6">
          <span className="absolute -left-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#2563EB] bg-white" />
          <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ActionBadge action={entry.action} />
                <span className="text-xs font-semibold text-[#101C2C]">
                  {formatActionLabel(entry.action)}
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                #{entry.sequenceNum} · {formatDateTime(entry.timestamp)}
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-600">
              Actor: <strong className="text-[#101C2C]">{entry.actor.name}</strong> (
              {entry.actor.email})
              {entry.document && (
                <>
                  {' · '}Document:{' '}
                  <strong className="text-[#101C2C]">{entry.document.originalFilename}</strong>
                </>
              )}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-400 truncate">
              Hash: {entry.entryHash}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
