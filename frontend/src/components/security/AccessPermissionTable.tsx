import { Link } from 'react-router-dom';
import { ArrowLeftRight, History, ShieldOff } from 'lucide-react';
import { PermissionLevel } from '../../types';
import { formatDateTime } from '../../utils/format';
import { FileIcon } from '../documents/FileIcon';
import { PermissionBadge } from '../documents/PermissionBadge';

export interface FlattenedPermissionRow {
  permissionId: string;
  documentId: string;
  documentName: string;
  mimeType: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  permissionLevel: PermissionLevel;
  grantedAt: string;
}

interface AccessPermissionTableProps {
  rows: FlattenedPermissionRow[];
  busyId: string | null;
  onChangePermission: (row: FlattenedPermissionRow, nextLevel: PermissionLevel) => void;
  onRequestRevoke: (row: FlattenedPermissionRow) => void;
}

export function AccessPermissionTable({
  rows,
  busyId,
  onChangePermission,
  onRequestRevoke,
}: AccessPermissionTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
        <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3.5">Document</th>
            <th className="px-4 py-3.5">Recipient</th>
            <th className="px-4 py-3.5">Email</th>
            <th className="px-4 py-3.5">Permission</th>
            <th className="px-4 py-3.5">Granted Date</th>
            <th className="px-4 py-3.5">Status</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {rows.map((row) => {
            const nextLevel: PermissionLevel =
              row.permissionLevel === 'VIEW' ? 'DOWNLOAD' : 'VIEW';
            const isBusy = busyId === row.permissionId;

            return (
              <tr key={row.permissionId} className="hover:bg-slate-50/80">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileIcon mimeType={row.mimeType} className="h-4 w-4 shrink-0" />
                    <Link
                      to={`/documents/${row.documentId}`}
                      className="truncate max-w-[180px] text-xs font-semibold text-[#101C2C] hover:text-[#2563EB]"
                    >
                      {row.documentName}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs font-medium text-[#101C2C] whitespace-nowrap">
                  {row.recipientName}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                  {row.recipientEmail}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <PermissionBadge level={row.permissionLevel} />
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                  {formatDateTime(row.grantedAt)}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                    Active
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onChangePermission(row, nextLevel)}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#101C2C] transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-50"
                      title={`Switch permission to ${nextLevel}`}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Switch to {nextLevel}
                    </button>
                    <Link
                      to={`/documents/${row.documentId}/audit`}
                      title="View Document Audit History"
                      className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 hover:text-[#101C2C]"
                    >
                      <History className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRequestRevoke(row)}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      Revoke Access
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
