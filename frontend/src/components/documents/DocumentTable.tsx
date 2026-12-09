import { Link } from 'react-router-dom';
import {
  Download,
  Eye,
  History,
  KeyRound,
  Lock,
  Share2,
  Trash2,
} from 'lucide-react';
import { OwnedDocument } from '../../types';
import { formatBytes, formatDateTime, formatFileTypeLabel } from '../../utils/format';
import { FileIcon } from './FileIcon';

interface DocumentTableProps {
  documents: OwnedDocument[];
  onShare: (doc: OwnedDocument) => void;
  onDownload: (doc: OwnedDocument) => void;
  onDelete: (doc: OwnedDocument) => void;
  deletingId?: string | null;
}

export function DocumentTable({
  documents,
  onShare,
  onDownload,
  onDelete,
  deletingId,
}: DocumentTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
        <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3.5">Document</th>
            <th className="px-4 py-3.5">File Type</th>
            <th className="px-4 py-3.5">File Size</th>
            <th className="px-4 py-3.5">Uploaded Date</th>
            <th className="px-4 py-3.5">Sharing Status</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {documents.map((doc) => (
            <tr key={doc.id} className="transition-colors hover:bg-slate-50/80">
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA]">
                    <FileIcon mimeType={doc.mimeType} />
                  </div>
                  <Link
                    to={`/documents/${doc.id}`}
                    className="truncate max-w-[220px] sm:max-w-xs font-semibold text-[#101C2C] hover:text-[#2563EB] transition-colors"
                  >
                    {doc.originalFilename}
                  </Link>
                </div>
              </td>
              <td className="px-4 py-3.5 whitespace-nowrap">
                <span className="rounded-[6px] border border-[#E2E8F0] bg-[#F4F6FA] px-2 py-0.5 text-[11px] font-semibold text-[#17283D]">
                  {formatFileTypeLabel(doc.mimeType, doc.originalFilename)}
                </span>
              </td>
              <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                {formatBytes(doc.fileSize)}
              </td>
              <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                {formatDateTime(doc.createdAt)}
              </td>
              <td className="px-4 py-3.5 whitespace-nowrap">
                {doc.activeShareCount === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    <Lock className="h-3 w-3 text-slate-500" />
                    Private
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onShare(doc)}
                    className="inline-flex items-center gap-1 rounded-[6px] bg-[#DBEAFE] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] transition hover:bg-blue-200/70"
                  >
                    <Share2 className="h-3 w-3" />
                    Shared ({doc.activeShareCount})
                  </button>
                )}
              </td>
              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1.5">
                  <Link
                    to={`/documents/${doc.id}`}
                    aria-label={`View ${doc.originalFilename}`}
                    title="View Document"
                    className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 transition hover:border-[#C0C7D1] hover:text-[#101C2C]"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDownload(doc)}
                    aria-label={`Download ${doc.originalFilename}`}
                    title="Download"
                    className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 transition hover:border-[#C0C7D1] hover:text-[#101C2C]"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onShare(doc)}
                    className="inline-flex items-center gap-1 rounded-[8px] bg-[#2563EB] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                  <Link
                    to="/access"
                    title="Manage Access"
                    aria-label="Manage Access"
                    className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 transition hover:border-[#C0C7D1] hover:text-[#101C2C]"
                  >
                    <KeyRound className="h-4 w-4" />
                  </Link>
                  <Link
                    to={`/documents/${doc.id}/audit`}
                    title="View Audit History"
                    aria-label={`Audit history for ${doc.originalFilename}`}
                    className="rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 text-slate-600 transition hover:border-[#C0C7D1] hover:text-[#101C2C]"
                  >
                    <History className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === doc.id}
                    onClick={() => onDelete(doc)}
                    title="Delete Document"
                    aria-label={`Delete ${doc.originalFilename}`}
                    className="rounded-[8px] border border-red-200 bg-white p-1.5 text-[#DC2626] transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
