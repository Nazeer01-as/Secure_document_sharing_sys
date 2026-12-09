import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-[12px] border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#101C2C]">{title}</p>
          <p className="mt-0.5 text-xs text-red-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-red-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
