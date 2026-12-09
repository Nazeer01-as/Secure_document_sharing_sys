import { File, FileCode, FileImage, FileText } from 'lucide-react';

export function FileIcon({
  mimeType,
  className = 'h-4 w-4',
}: {
  mimeType: string;
  className?: string;
}) {
  if (mimeType.startsWith('image/')) {
    return <FileImage className={`${className} text-[#0284C7]`} />;
  }
  if (mimeType === 'application/pdf') {
    return <FileText className={`${className} text-[#DC2626]`} />;
  }
  if (mimeType === 'text/plain') {
    return <FileCode className={`${className} text-slate-600`} />;
  }
  if (mimeType.includes('word')) {
    return <FileText className={`${className} text-[#2563EB]`} />;
  }
  return <File className={`${className} text-slate-500`} />;
}
