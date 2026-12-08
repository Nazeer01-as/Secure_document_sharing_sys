import { Crown, Download, Eye } from 'lucide-react';
import { PermissionLevel } from '../types';

export function PermissionBadge({
  level,
}: {
  level: PermissionLevel | 'OWNER';
}) {
  if (level === 'OWNER') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
        <Crown className="h-3 w-3 text-amber-400" />
        Owner
      </span>
    );
  }

  if (level === 'DOWNLOAD') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
        <Download className="h-3 w-3" />
        Download
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300">
      <Eye className="h-3 w-3" />
      View Only
    </span>
  );
}
