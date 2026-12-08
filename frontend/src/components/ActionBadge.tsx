import { AuditAction } from '../types';

const ACTION_STYLES: Record<AuditAction, string> = {
  REGISTER: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  LOGIN: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  LOGOUT: 'bg-slate-100 text-slate-600 ring-slate-400/20',
  UPLOAD: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  SHARE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REVOKE: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  VIEW: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  DOWNLOAD: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  DELETE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export function ActionBadge({ action }: { action: AuditAction }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        ACTION_STYLES[action] || 'bg-slate-100 text-slate-700 ring-slate-400/20'
      }`}
    >
      {action}
    </span>
  );
}
