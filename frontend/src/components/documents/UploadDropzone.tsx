import { DragEvent, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { formatBytes } from '../../utils/format';

const ACCEPTED_EXTENSIONS = '.pdf,.doc,.docx,.txt,.png,.jpg,.jpeg';

interface UploadDropzoneProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  disabled?: boolean;
}

export function UploadDropzone({
  selectedFile,
  onSelectFile,
  disabled = false,
}: UploadDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  function handleDragOver(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    if (!disabled) setDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) onSelectFile(dropped);
  }

  return (
    <div className="space-y-3">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-6 py-12 text-center transition ${
          dragging
            ? 'border-[#2563EB] bg-[#DBEAFE]/40'
            : 'border-[#C0C7D1] bg-[#F4F6FA]/80 hover:border-[#2563EB] hover:bg-[#DBEAFE]/20'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#DBEAFE] text-[#2563EB] mb-3">
          <FileUp className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-[#101C2C]">
          {selectedFile ? selectedFile.name : 'Drag & drop your confidential document here'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {selectedFile
            ? `${formatBytes(selectedFile.size)} · Ready for backend signature verification`
            : 'or click to browse · Supports PDF, DOC, DOCX, TXT, PNG, JPG up to 10 MB'}
        </p>
        <input
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          disabled={disabled}
          onChange={(e) => onSelectFile(e.target.files?.[0] ?? null)}
          className="sr-only"
        />
      </label>

      {selectedFile && !disabled && (
        <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] px-3.5 py-2 text-xs">
          <span className="truncate font-medium text-[#101C2C]">
            Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
          </span>
          <button
            type="button"
            onClick={() => onSelectFile(null)}
            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#DC2626]"
          >
            <X className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
