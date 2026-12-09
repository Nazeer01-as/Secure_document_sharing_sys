import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number | string;
  description: string;
  icon: LucideIcon;
  accent?: 'navy' | 'blue' | 'green' | 'info';
}

const ACCENT_MAP = {
  navy: 'bg-[#101C2C] text-white',
  blue: 'bg-[#2563EB] text-white',
  green: 'bg-[#16A34A] text-white',
  info: 'bg-[#0284C7] text-white',
};

export function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  accent = 'navy',
}: MetricCardProps) {
  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#C0C7D1]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-[8px] ${ACCENT_MAP[accent]}`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-[#101C2C] tabular-nums sm:text-3xl">
        {value}
      </p>
      <p className="mt-1.5 text-xs text-slate-500">{description}</p>
    </div>
  );
}
