import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  variant?: 'danger' | 'warning';
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  variant = 'danger',
}: ConfirmDialogProps) {
  const btnStyle =
    variant === 'danger'
      ? 'bg-[#DC2626] hover:bg-red-700 text-white'
      : 'bg-[#D97706] hover:bg-amber-700 text-white';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
              variant === 'danger'
                ? 'bg-red-50 text-[#DC2626]'
                : 'bg-amber-50 text-[#D97706]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-sm leading-relaxed text-slate-600">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-[8px] border border-[#C0C7D1] bg-white px-4 py-2 text-sm font-medium text-[#101C2C] transition hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-[8px] px-4 py-2 text-sm font-semibold shadow-xs transition disabled:opacity-60 ${btnStyle}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
