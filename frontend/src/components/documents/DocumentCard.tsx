import { Link } from 'react-router-dom';
import { Download, Eye, History, Lock, Share2, Trash2 } from 'lucide-react';
import { OwnedDocument } from '../../types';
import { formatBytes, formatDateShort, formatFileTypeLabel } from '../../utils/format';
import { FileIcon } from './FileIcon';

interface DocumentCardProps {
  doc: OwnedDocument;
  onShare: (doc: OwnedDocument) => void;
  onDownload: (doc: OwnedDocument) => void;
  onDelete: (doc: OwnedDocument) => void;
}

export function DocumentCard({
  doc,
  onShare,
  onDownload,
  onDelete,
}: DocumentCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#C0C7D1]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA]">
            <FileIcon mimeType={doc.mimeType} className="h-5 w-5" />
          </div>
          {doc.activeShareCount === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              <Lock className="h-3 w-3" />
              Private
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#DBEAFE] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
              <Share2 className="h-3 w-3" />
              Shared ({doc.activeShareCount})
            </span>
          )}
        </div>

        <Link
          to={`/documents/${doc.id}`}
          className="mt-4 block truncate text-sm font-semibold text-[#101C2C] hover:text-[#2563EB]"
        >
          {doc.originalFilename}
        </Link>
        <p className="mt-1 text-xs text-slate-500">
          {formatFileTypeLabel(doc.mimeType, doc.originalFilename)} · {formatBytes(doc.fileSize)}{' '}
          · {formatDateShort(doc.createdAt)}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5">
        <div className="flex items-center gap-1">
          <Link
            to={`/documents/${doc.id}`}
            title="View"
            className="rounded-[8px] border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#101C2C]"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onDownload(doc)}
            title="Download"
            className="rounded-[8px] border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#101C2C]"
          >
            <Download className="h-4 w-4" />
          </button>
          <Link
            to={`/documents/${doc.id}/audit`}
            title="Audit History"
            className="rounded-[8px] border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#101C2C]"
          >
            <History className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(doc)}
            title="Delete"
            className="rounded-[8px] border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onShare(doc)}
          className="inline-flex items-center gap-1 rounded-[8px] bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share
        </button>
      </div>
    </div>
  );
}
