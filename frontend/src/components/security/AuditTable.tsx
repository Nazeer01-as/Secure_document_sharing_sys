import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { AuditLogEntry } from '../../types';
import { formatDateTime } from '../../utils/format';
import { ActionBadge } from './ActionBadge';

export function AuditTable({ logs }: { logs: AuditLogEntry[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
        <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3.5">Event ID</th>
            <th className="px-4 py-3.5">Actor</th>
            <th className="px-4 py-3.5">Action</th>
            <th className="px-4 py-3.5">Document</th>
            <th className="px-4 py-3.5">Timestamp</th>
            <th className="px-4 py-3.5 text-right">Event Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {logs.map((entry) => {
            const isExpanded = expandedId === entry.id;
            return (
              <Fragment key={entry.id}>
                <tr className="transition-colors hover:bg-slate-50/80">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-mono text-xs font-semibold text-[#101C2C]">
                      #{entry.sequenceNum}
                    </span>
                    <span className="ml-2 hidden xl:inline font-mono text-[11px] text-slate-400">
                      {entry.id.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-semibold text-[#101C2C]">{entry.actor.name}</p>
                    <p className="text-[11px] text-slate-500">{entry.actor.email}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <ActionBadge action={entry.action} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-700 max-w-[200px] truncate">
                    {entry.document ? (
                      <span>
                        {entry.document.originalFilename}
                        {entry.document.isDeleted && (
                          <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#DC2626]">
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
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#101C2C] hover:bg-slate-50"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      Inspect
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-[#F4F6FA]/70">
                    <td colSpan={6} className="px-6 py-4">
                      <div className="grid gap-3 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-[#101C2C] mb-1">Cryptographic Chain</p>
                          <p className="font-mono text-[11px] text-slate-600 break-all">
                            <span className="font-semibold">Event UUID:</span> {entry.id}
                          </p>
                          <p className="font-mono text-[11px] text-slate-600 break-all mt-1">
                            <span className="font-semibold">Prev Hash:</span> {entry.previousHash}
                          </p>
                          <p className="font-mono text-[11px] text-slate-600 break-all mt-1">
                            <span className="font-semibold">Entry Hash:</span> {entry.entryHash}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#101C2C] mb-1">Recorded Metadata</p>
                          <pre className="rounded-[8px] border border-[#E2E8F0] bg-white p-2.5 font-mono text-[11px] text-slate-700 overflow-x-auto">
                            {JSON.stringify(entry.metadata, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
