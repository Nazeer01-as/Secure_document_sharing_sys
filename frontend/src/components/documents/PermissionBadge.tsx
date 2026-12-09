import { Crown, Download, Eye } from 'lucide-react';
import { PermissionLevel } from '../../types';

export function PermissionBadge({
  level,
}: {
  level: PermissionLevel | 'OWNER';
}) {
  if (level === 'OWNER') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#101C2C] px-2 py-0.5 text-[11px] font-semibold text-white">
        <Crown className="h-3 w-3 text-[#C0C7D1]" />
        OWNER
      </span>
    );
  }

  if (level === 'DOWNLOAD') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A] ring-1 ring-inset ring-green-600/20">
        <Download className="h-3 w-3" />
        DOWNLOAD
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#DBEAFE] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] ring-1 ring-inset ring-blue-600/20">
      <Eye className="h-3 w-3" />
      VIEW
    </span>
  );
}
