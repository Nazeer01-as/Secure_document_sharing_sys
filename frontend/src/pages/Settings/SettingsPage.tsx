import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, KeyRound, Lock, LogOut, Save, ShieldCheck } from 'lucide-react';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PasswordInput } from '../../components/forms/PasswordInput';
import { PageContainer } from '../../components/layout/PageContainer';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';
import { evaluatePasswordStrength } from '../../utils/format';

export function SettingsPage() {
  const { user, setUserState, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile(name);
      setUserState(updated);
      showToast({
        variant: 'success',
        title: 'Account Details Updated',
        description: 'Your display name has been saved.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update Failed',
        description: getApiErrorMessage(err, 'Unable to update profile'),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (strength.score < 4) {
      setPasswordError(
        'New password must be 8+ characters with uppercase, lowercase, and a number.'
      );
      return;
    }

    setChangingPassword(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        variant: 'success',
        title: 'Password Changed',
        description: 'Other active sessions for your account have been invalidated.',
      });
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Unable to change password'));
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <PageContainer
      title="Settings"
      subtitle="Manage account details, password credentials, and active session security."
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Account Settings */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5">
          <div className="border-b border-[#E2E8F0] pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#101C2C]">
              Account Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Email address and role are locked for identity &amp; audit integrity.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="settings-name" required>
              <Input
                id="settings-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField label="Email Address" htmlFor="settings-email">
              <Input id="settings-email" type="email" value={user?.email || ''} disabled />
            </FormField>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={savingProfile || name.trim() === user?.name}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Update Account Details'}
              </button>
            </div>
          </form>
        </section>

        {/* Password Management */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
            <KeyRound className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#101C2C]">
              Password Management
            </h2>
          </div>

          {passwordError && (
            <div
              role="alert"
              className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
            >
              {passwordError}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <FormField label="Current Password" htmlFor="settings-curr-pw" required>
              <PasswordInput
                id="settings-curr-pw"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </FormField>

            <FormField
              label="New Password"
              htmlFor="settings-new-pw"
              hint="8+ chars, uppercase, lowercase, and a number."
              required
            >
              <PasswordInput
                id="settings-new-pw"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </FormField>

            <FormField label="Confirm New Password" htmlFor="settings-confirm-pw" required>
              <PasswordInput
                id="settings-confirm-pw"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>

            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#101C2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17283D] disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {changingPassword ? 'Updating Password...' : 'Change Password'}
            </button>
          </form>
        </section>

        {/* Security Settings */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
            <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#101C2C]">
              Security Settings
            </h2>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-[#101C2C]">
                Active HTTP-Only Session ({user?.role})
              </p>
              <p>
                Authentication uses an opaque server-side session cookie (`tv_session`) paired
                with signed `X-CSRF-Token` validation. Nothing is stored in localStorage.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center gap-2 rounded-[8px] border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Terminate Session
            </button>
          </div>
        </section>

        {/* Application Information */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
            <Info className="h-4 w-4 text-[#0284C7]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#101C2C]">
              Application Information
            </h2>
          </div>
          <div className="grid gap-3 text-xs text-slate-600 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-[#101C2C]">TrustVault Version</p>
              <p className="mt-0.5">v1.0.0 — Enterprise Security Command Center</p>
            </div>
            <div>
              <p className="font-semibold text-[#101C2C]">Privacy &amp; Governance</p>
              <p className="mt-0.5">
                Private-by-default uploads, immediate revocation, and SHA-256 hash-chained
                PostgreSQL audit logging.
              </p>
            </div>
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
