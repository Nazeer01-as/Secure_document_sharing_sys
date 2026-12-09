import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';

interface QuickActionButtonProps {
  label: string;
  description: string;
  icon: LucideIcon;
  to?: string;
  onClick?: () => void;
}

export function QuickActionButton({
  label,
  description,
  icon: Icon,
  to,
  onClick,
}: QuickActionButtonProps) {
  const className =
    'flex items-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white p-3.5 text-left transition hover:border-[#2563EB] hover:bg-[#DBEAFE]/20 w-full';

  const content = (
    <>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#101C2C]">{label}</p>
        <p className="truncate text-[11px] text-slate-500">{description}</p>
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}
