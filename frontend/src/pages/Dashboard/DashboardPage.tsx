import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  History,
  KeyRound,
  Share2,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { CardGridSkeleton, TableSkeleton } from '../../components/common/LoadingSkeleton';
import { Modal } from '../../components/common/Modal';
import { ActivityTable } from '../../components/dashboard/ActivityTable';
import { MetricCard } from '../../components/dashboard/MetricCard';
import { QuickActionButton } from '../../components/dashboard/QuickActionButton';
import { RecentDocuments } from '../../components/dashboard/RecentDocuments';
import { SecurityStatusCard } from '../../components/dashboard/SecurityStatusCard';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { PageContainer } from '../../components/layout/PageContainer';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { auditService } from '../../services/audit.service';
import { documentService } from '../../services/document.service';
import { AuditLogEntry, AuditVerificationResult, OwnedDocument } from '../../types';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [ownedDocs, setOwnedDocs] = useState<OwnedDocument[]>([]);
  const [ownedTotal, setOwnedTotal] = useState(0);
  const [sharedWithMeTotal, setSharedWithMeTotal] = useState(0);
  const [activityLogs, setActivityLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [sharePickerOpen, setSharePickerOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<OwnedDocument | null>(null);

  const loadCommandCenter = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ownedRes, sharedRes, activityRes] = await Promise.all([
        documentService.listOwned(1, 50),
        documentService.listShared(1, 5),
        auditService.getMyActivity({ page: 1, limit: 15 }),
      ]);

      setOwnedDocs(ownedRes.documents);
      setOwnedTotal(ownedRes.pagination.total);
      setSharedWithMeTotal(sharedRes.pagination.total);
      setActivityLogs(activityRes.logs);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load Command Center metrics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCommandCenter();
  }, [loadCommandCenter]);

  async function handleVerifyAudit() {
    setVerifying(true);
    try {
      const result = await auditService.verifyIntegrity();
      setVerification(result);
      setVerifiedAt(new Date().toISOString());
      showToast({
        variant: result.valid ? 'success' : 'error',
        title: result.valid ? 'Audit Chain Verified' : 'Integrity Check Failed',
        description: result.valid
          ? `${result.verifiedEntries} entries checked from genesis.`
          : result.reason ?? 'Hash mismatch detected.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Verification Error',
        description: getApiErrorMessage(err, 'Unable to verify audit chain'),
      });
    } finally {
      setVerifying(false);
    }
  }

  const sharedDocumentsCount = ownedDocs.filter((d) => d.activeShareCount > 0).length;
  const activePermissionsCount = ownedDocs.reduce((sum, d) => sum + d.activeShareCount, 0);
  const recentRevocations = activityLogs.filter((l) => l.action === 'REVOKE').length;
  const recentViews = activityLogs.filter((l) => l.action === 'VIEW').length;
  const recentDownloads = activityLogs.filter((l) => l.action === 'DOWNLOAD').length;

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <PageContainer
      title="Security Command Center"
      subtitle="Monitor your documents, manage access, and review security activity."
      actions={
        <div className="flex items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          <span className="font-semibold text-[#101C2C]">{user?.name}</span>
          <span className="text-[#C0C7D1]">|</span>
          <span>{todayLabel}</span>
        </div>
      }
    >
      {error && <ErrorState message={error} onRetry={loadCommandCenter} />}

      {/* Metric Cards */}
      {loading ? (
        <CardGridSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total Documents"
            value={ownedTotal}
            description="Private & shared files you own"
            icon={FileText}
            accent="navy"
          />
          <MetricCard
            label="Shared Documents"
            value={sharedDocumentsCount}
            description="Owned files with active recipients"
            icon={Share2}
            accent="blue"
          />
          <MetricCard
            label="Active Permissions"
            value={activePermissionsCount}
            description="Total active recipient grants"
            icon={KeyRound}
            accent="green"
          />
          <MetricCard
            label="Shared With Me"
            value={sharedWithMeTotal}
            description="External documents accessible to you"
            icon={Users}
            accent="info"
          />
        </div>
      )}

      {/* Security Overview */}
      <SecurityStatusCard
        activePermissions={activePermissionsCount}
        recentRevocations={recentRevocations}
        recentViews={recentViews}
        recentDownloads={recentDownloads}
        verification={verification}
        verifiedAt={verifiedAt}
        verifying={verifying}
        onVerify={handleVerifyAudit}
      />

      {/* Quick Actions */}
      <section aria-label="Quick Actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionButton
          label="Upload Document"
          description="Verify signature & store privately"
          icon={Upload}
          to="/upload"
        />
        <QuickActionButton
          label="Share Document"
          description="Grant VIEW or DOWNLOAD access"
          icon={Share2}
          onClick={() => {
            if (ownedDocs.length === 0) {
              showToast({
                variant: 'info',
                title: 'No Documents to Share',
                description: 'Upload a document first before granting recipient access.',
              });
              return;
            }
            setSharePickerOpen(true);
          }}
        />
        <QuickActionButton
          label="Manage Permissions"
          description="Review or revoke active grants"
          icon={KeyRound}
          to="/access"
        />
        <QuickActionButton
          label="View Audit Trail"
          description="Inspect cryptographic ledger"
          icon={History}
          to="/audit"
        />
      </section>

      {/* Activity + Recent Documents */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="xl:col-span-7 rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#101C2C]">Recent Security Activity</h2>
              <p className="text-xs text-slate-500">
                Latest server-recorded audit actions across your account
              </p>
            </div>
          </div>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : activityLogs.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              No audit activity recorded yet.
            </p>
          ) : (
            <ActivityTable logs={activityLogs.slice(0, 6)} />
          )}
        </section>

        <section className="xl:col-span-5 rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="text-sm font-bold text-[#101C2C]">Recent Documents</h2>
            <p className="text-xs text-slate-500">Your latest encrypted vault uploads</p>
          </div>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : ownedDocs.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              Upload your first confidential document to see it here.
            </p>
          ) : (
            <RecentDocuments
              documents={ownedDocs.slice(0, 5)}
              ownerName={user?.name || 'You'}
              onShare={(doc) => setShareTarget(doc)}
            />
          )}
        </section>
      </div>

      {/* Document selector modal when clicking Quick Action -> Share Document */}
      <Modal
        open={sharePickerOpen}
        onClose={() => setSharePickerOpen(false)}
        title="Select Document to Share"
        subtitle="Choose one of your owned documents to manage access"
        maxWidthClass="max-w-lg"
      >
        <ul className="divide-y divide-[#E2E8F0] rounded-[10px] border border-[#E2E8F0]">
          {ownedDocs.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#101C2C]">
                  {doc.originalFilename}
                </p>
                <p className="text-xs text-slate-500">
                  {doc.activeShareCount > 0
                    ? `Shared with ${doc.activeShareCount} recipient(s)`
                    : 'Private'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSharePickerOpen(false);
                  setShareTarget(doc);
                }}
                className="shrink-0 rounded-[8px] bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Select
              </button>
            </li>
          ))}
        </ul>
      </Modal>

      {shareTarget && (
        <ShareDocumentModal
          documentId={shareTarget.id}
          documentName={shareTarget.originalFilename}
          onClose={() => setShareTarget(null)}
          onChanged={loadCommandCenter}
        />
      )}
    </PageContainer>
  );
}
