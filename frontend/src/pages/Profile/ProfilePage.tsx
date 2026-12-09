import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save, ShieldCheck } from 'lucide-react';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PageContainer } from '../../components/layout/PageContainer';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';
import { formatDateTime, getInitials } from '../../utils/format';

export function ProfilePage() {
  const { user, setUserState, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpdateName(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await authService.updateProfile(name);
      setUserState(updated);
      showToast({
        variant: 'success',
        title: 'Profile Updated',
        description: 'Your display name has been saved.',
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <PageContainer
      title="User Profile"
      subtitle="Manage your verified account identity and active session."
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E2E8F0] pb-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#101C2C] text-lg font-bold text-white">
                {user ? getInitials(user.name) : 'U'}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#101C2C]">{user?.name}</h2>
                <p className="text-sm text-slate-500">{user?.email}</p>
              </div>
            </div>
            <span className="inline-flex self-start sm:self-auto items-center rounded-[6px] bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
              Role: {user?.role}
            </span>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-400">
                Email Address
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#101C2C]">{user?.email}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-slate-400">
                Account Created
              </dt>
              <dd className="mt-1 text-sm text-slate-700">
                {user?.createdAt ? formatDateTime(user.createdAt) : '—'}
              </dd>
            </div>
          </dl>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleUpdateName} className="space-y-4 border-t border-[#E2E8F0] pt-6">
            <FormField label="Full Name" htmlFor="profile-name" required>
              <Input
                id="profile-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={saving || name.trim() === user?.name}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>

              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Change Password in Settings
              </Link>
            </div>
          </form>

          <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#16A34A]">
              <ShieldCheck className="h-4 w-4" />
              Server-side HTTP-only session active
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
