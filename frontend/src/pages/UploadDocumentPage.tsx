import { ChangeEvent, FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileUp, Lock, Upload } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { formatBytes } from '../utils/format';

const ACCEPTED_EXTENSIONS = '.pdf,.doc,.docx,.txt,.png,.jpg,.jpeg';

export function UploadDocumentPage() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a file to upload.');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const res = await apiClient.post<{ document: { id: string } }>(
        '/api/documents/upload',
        formData
      );
      navigate(`/documents/${res.data.document.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload document'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upload Document</h1>
        <p className="mt-1 text-sm text-slate-500">
          Files are verified by binary signature on the backend and stored in a private bucket.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center transition hover:border-blue-500 hover:bg-blue-50/30">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 mb-3">
              <FileUp className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {selectedFile ? selectedFile.name : 'Click to choose a confidential document'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {selectedFile
                ? `Selected size: ${formatBytes(selectedFile.size)}`
                : 'Supported: PDF, DOC, DOCX, TXT, PNG, JPG (max 10 MB)'}
            </p>
            <input
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="rounded-xl bg-slate-900 px-4 py-3.5 text-xs text-slate-300 flex items-start gap-3">
            <Lock className="h-4 w-4 text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-white">Private By Default Guarantee</p>
              <p className="mt-0.5 text-slate-400">
                No other user can view or download this document until you explicitly share it.
                Internal storage identifiers are never exposed.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={!selectedFile || uploading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? (
              <>Uploading &amp; Verifying Signature...</>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Encrypt &amp; Upload to Vault
              </>
            )}
          </button>

          {selectedFile && !uploading && (
            <p className="flex items-center justify-center gap-1.5 text-xs text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Ready for server-side magic-byte inspection
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
