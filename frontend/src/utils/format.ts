export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileTypeLabel(mimeType: string, filename: string): string {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'image/png') return 'PNG';
  if (mimeType === 'image/jpeg') return 'JPG';
  if (mimeType === 'text/plain') return 'TXT';
  if (mimeType === 'application/msword') return 'DOC';
  if (mimeType.includes('wordprocessingml')) return 'DOCX';
  const ext = filename.split('.').pop()?.toUpperCase();
  return ext || 'FILE';
}
