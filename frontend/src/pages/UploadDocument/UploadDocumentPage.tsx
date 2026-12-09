import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, Upload } from 'lucide-react';
import { UploadDropzone } from '../../components/documents/UploadDropzone';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PageContainer } from '../../components/layout/PageContainer';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { documentService } from '../../services/document.service';

export function UploadDocumentPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadedDoc, setUploadedDoc] = useState<{ id: string; originalFilename: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a file before uploading.');
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);

    try {
      const created = await documentService.upload(selectedFile, customName, setProgress);
      setUploadedDoc(created);
      showToast({
        variant: 'success',
        title: 'Document Stored Privately',
        description: `${created.originalFilename} passed signature verification.`,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload document'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <PageContainer
      title="Upload Document"
      subtitle="Upload confidential documents into private storage with server-side validation."
    >
      <div className="mx-auto max-w-2xl rounded-[12px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-xs space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
          >
            {error}
          </div>
        )}

        {uploadedDoc ? (
          <div className="space-y-5 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[10px] bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#101C2C]">Upload Complete</h2>
              <p className="mt-1 text-sm text-slate-600">
                <strong>{uploadedDoc.originalFilename}</strong> is stored privately and logged
                in the audit ledger.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(`/documents/${uploadedDoc.id}`)}
                className="rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Open Document Viewer
              </button>
              <Link
                to="/documents"
                className="rounded-[8px] border border-[#C0C7D1] bg-white px-4 py-2 text-xs font-semibold text-[#101C2C] hover:bg-slate-50"
              >
                Go to My Documents
              </Link>
              <button
                type="button"
                onClick={() => {
                  setUploadedDoc(null);
                  setSelectedFile(null);
                  setCustomName('');
                  setProgress(0);
                }}
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Upload Another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <UploadDropzone
              selectedFile={selectedFile}
              onSelectFile={(f) => {
                setError(null);
                setSelectedFile(f);
              }}
              disabled={uploading}
            />

            <FormField
              label="Document Name (Optional)"
              htmlFor="upload-doc-name"
              hint="Leave blank to keep the original filename. Original file extension is preserved."
            >
              <Input
                id="upload-doc-name"
                type="text"
                maxLength={200}
                disabled={uploading}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={selectedFile ? selectedFile.name : 'e.g., Q4-Audit-Brief'}
              />
            </FormField>

            {uploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>Uploading &amp; verifying binary signature...</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="flex items-start gap-2.5 rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] p-3.5">
                <Lock className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#101C2C]">Private By Default</p>
                  <p className="text-slate-600 mt-0.5">
                    Accessible only to you until shared. Internal storage keys are never exposed.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] p-3.5">
                <ShieldCheck className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#101C2C]">Backend Inspection</p>
                  <p className="text-slate-600 mt-0.5">
                    Server verifies size (10 MB max), MIME type, and file magic bytes.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading Document...' : 'Upload to Private Vault'}
            </button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}
