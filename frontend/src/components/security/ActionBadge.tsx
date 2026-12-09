import { AuditAction } from '../../types';

const ACTION_STYLES: Record<AuditAction, string> = {
  REGISTER: 'bg-[#DBEAFE] text-[#1D4ED8] ring-blue-600/20',
  LOGIN: 'bg-slate-100 text-[#17283D] ring-slate-400/30',
  LOGOUT: 'bg-slate-100 text-slate-600 ring-slate-400/20',
  UPLOAD: 'bg-sky-50 text-[#0284C7] ring-sky-600/20',
  SHARE: 'bg-green-50 text-[#16A34A] ring-green-600/20',
  REVOKE: 'bg-amber-50 text-[#D97706] ring-amber-600/20',
  VIEW: 'bg-[#DBEAFE]/70 text-[#2563EB] ring-blue-600/20',
  DOWNLOAD: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  DELETE: 'bg-red-50 text-[#DC2626] ring-red-600/20',
};

export function ActionBadge({ action }: { action: AuditAction }) {
  return (
    <span
      className={`inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
        ACTION_STYLES[action] || 'bg-slate-100 text-slate-700 ring-slate-400/20'
      }`}
    >
      {action}
    </span>
  );
}
