import { AuditLogEntry } from '../../types';
import { formatActionLabel, formatDateTime } from '../../utils/format';
import { ActionBadge } from '../security/ActionBadge';

export function ActivityTable({ logs }: { logs: AuditLogEntry[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
        <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3">User</th>
            <th className="px-4 py-3">Action</th>
            <th className="px-4 py-3">Document</th>
            <th className="px-4 py-3">Date &amp; Time</th>
            <th className="px-5 py-3 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {logs.map((log) => (
            <tr key={log.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3">
                <p className="text-xs font-semibold text-[#101C2C]">{log.actor.name}</p>
                <p className="text-[11px] text-slate-500">{log.actor.email}</p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <ActionBadge action={log.action} />
                  <span className="hidden xl:inline text-xs text-slate-600">
                    {formatActionLabel(log.action)}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 text-xs text-slate-700 max-w-[200px] truncate">
                {log.document?.originalFilename || '—'}
              </td>
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {formatDateTime(log.timestamp)}
              </td>
              <td className="px-5 py-3 text-right whitespace-nowrap">
                <span className="inline-flex items-center rounded-[6px] bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                  Recorded
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
