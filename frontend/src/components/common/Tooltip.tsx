import { ReactNode } from 'react';

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[#101C2C] px-2 py-1 text-[11px] font-medium text-white shadow-md group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}
