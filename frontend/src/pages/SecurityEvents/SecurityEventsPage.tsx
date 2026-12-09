import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Info, ShieldAlert } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { SearchInput } from '../../components/forms/SearchInput';
import { Select } from '../../components/forms/Select';
import { PageContainer } from '../../components/layout/PageContainer';
import { SecurityEventCard } from '../../components/security/SecurityEventCard';
import { getApiErrorMessage } from '../../services/api';
import { auditService } from '../../services/audit.service';
import {
  AuditLogEntry,
  AuditVerificationResult,
  SecuritySeverity,
} from '../../types';
import { getActionSeverity } from '../../utils/format';

export function SecurityEventsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SecuritySeverity>('ALL');

  const loadSecurityEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [activityRes, verifyRes] = await Promise.all([
        auditService.getMyActivity({ page: 1, limit: 50, order: 'desc' }),
        auditService.verifyIntegrity(),
      ]);
      setLogs(activityRes.logs);
      setVerification(verifyRes);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load security events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSecurityEvents();
  }, [loadSecurityEvents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      const sev = getActionSeverity(entry.action);
      if (severityFilter !== 'ALL' && sev !== severityFilter) return false;
      if (
        q &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.actor.email.toLowerCase().includes(q) &&
        !(entry.document?.originalFilename.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, search, severityFilter]);

  return (
    <PageContainer
      title="Security Events"
      subtitle="Chronological monitor of confirmed authentication, access, sharing, and revocation events."
    >
      <div className="flex items-start gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-3 text-xs text-slate-600">
        <Info className="h-4 w-4 text-[#0284C7] shrink-0 mt-0.5" />
        <p>
          <strong>Audit Transparency:</strong> TrustVault records confirmed security actions
          transactionally in PostgreSQL (`REGISTER`, `LOGIN`, `LOGOUT`, `UPLOAD`, `SHARE`,
          `REVOKE`, `VIEW`, `DOWNLOAD`, `DELETE`). Failed login attempts are blocked and
          rate-limited (`401`/`429`) by the API and are not fabricated here.
        </p>
      </div>

      {verification && !verification.valid && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[10px] border border-red-300 bg-red-50 p-4 text-xs text-[#DC2626]"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Critical Security Alert: Audit Chain Integrity Failure</p>
            <p className="mt-0.5">
              Sequence #{verification.firstTamperedSequence} failed hash-chain verification:{' '}
              {verification.reason}
            </p>
          </div>
        </div>
      )}

      {error && <ErrorState message={error} onRetry={loadSecurityEvents} />}

      <div className="grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search event, user email, or document..."
          ariaLabel="Search security events"
        />
        <Select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | SecuritySeverity)}
        >
          <option value="ALL">All Severities</option>
          <option value="info">Informational (Login / View / Share / Upload)</option>
          <option value="warning">Warning (Revoke / Delete)</option>
          <option value="critical">Critical</option>
        </Select>
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
          <TableSkeleton rows={5} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No matching security events"
          description="No confirmed audit events match your current filter."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <SecurityEventCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
