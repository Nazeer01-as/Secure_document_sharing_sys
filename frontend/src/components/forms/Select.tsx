import { SelectHTMLAttributes } from 'react';

export function Select({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-[8px] border border-[#C0C7D1] bg-white px-3 py-2 text-sm text-[#101C2C] transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
