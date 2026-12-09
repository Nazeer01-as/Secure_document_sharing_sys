import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
      <Link to="/dashboard" className="font-medium hover:text-[#2563EB] transition-colors">
        TrustVault
      </Link>
      {items.map((item, idx) => (
        <Fragment key={`${item.label}-${idx}`}>
          <ChevronRight className="h-3.5 w-3.5 text-[#C0C7D1] shrink-0" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to} className="font-medium hover:text-[#2563EB] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#101C2C] truncate max-w-[180px] sm:max-w-xs">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
