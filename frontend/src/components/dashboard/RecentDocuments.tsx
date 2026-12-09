import { Link } from 'react-router-dom';
import { Lock, Share2 } from 'lucide-react';
import { OwnedDocument } from '../../types';
import { formatDateShort, formatFileTypeLabel } from '../../utils/format';
import { FileIcon } from '../documents/FileIcon';

interface RecentDocumentsProps {
  documents: OwnedDocument[];
  ownerName: string;
  onShare: (doc: OwnedDocument) => void;
}

export function RecentDocuments({
  documents,
  ownerName,
  onShare,
}: RecentDocumentsProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
        <thead className="bg-[#F4F6FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3">Document</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Owner</th>
            <th className="px-4 py-3">Uploaded</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-5 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {documents.map((doc) => (
            <tr key={doc.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileIcon mimeType={doc.mimeType} className="h-4 w-4 shrink-0" />
                  <Link
                    to={`/documents/${doc.id}`}
                    className="truncate max-w-[190px] text-xs font-semibold text-[#101C2C] hover:text-[#2563EB]"
                  >
                    {doc.originalFilename}
                  </Link>
                </div>
              </td>
              <td className="px-4 py-3 text-xs font-medium text-slate-600 whitespace-nowrap">
                {formatFileTypeLabel(doc.mimeType, doc.originalFilename)}
              </td>
              <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{ownerName}</td>
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {formatDateShort(doc.createdAt)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {doc.activeShareCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#DBEAFE] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                    <Share2 className="h-3 w-3" />
                    Shared ({doc.activeShareCount})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <Lock className="h-3 w-3" />
                    Private
                  </span>
                )}
              </td>
              <td className="px-5 py-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onShare(doc)}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  Manage
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
