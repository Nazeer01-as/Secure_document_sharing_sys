import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, HelpCircle, Lock, ShieldCheck } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PasswordInput } from '../../components/forms/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { ensureCsrfToken, getApiErrorMessage } from '../../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  // Pre-warm Render backend & cache CSRF token while the user enters credentials
  useEffect(() => {
    ensureCsrfToken().catch(() => undefined);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setSlowNotice(false);
    const slowTimer = window.setTimeout(() => setSlowNotice(true), 3000);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      window.clearTimeout(slowTimer);
      setSubmitting(false);
      setSlowNotice(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] lg:grid lg:grid-cols-12">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#101C2C] p-10 text-white border-r border-[#17283D]">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight">Vaultora</span>
              <span className="block text-xs text-[#C0C7D1]">
                Secure Document Governance Platform
              </span>
            </div>
          </Link>

          <h2 className="mt-12 text-3xl font-bold tracking-tight leading-snug">
            Your Documents. Your Control. Your Security.
          </h2>
          <p className="mt-3 text-sm text-[#C0C7D1]">
            Access your confidential vault and permission controls.
          </p>

          <ul className="mt-8 space-y-3 text-xs text-[#E2E8F0]">
            {[
              'Server-side session authentication',
              'HTTP-only cookies with CSRF protection',
              'Every access logged in the audit chain',
            ].map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#C0C7D1]/70">Vaultora · Secure Document Governance</p>
      </div>

      {/* Right login form */}
      <div className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-[#101C2C]">Vaultora</span>
            </Link>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-[#101C2C]">Sign in</h1>
            <p className="mt-1 text-sm text-slate-500">Enter your credentials to continue.</p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <FormField label="Email Address" htmlFor="login-email" required>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                />
              </FormField>

              <FormField label="Password" htmlFor="login-password" required>
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </FormField>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? slowNotice
                    ? 'Waking up server & signing in...'
                    : 'Signing In...'
                  : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Reset"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-slate-600">
          <div className="flex items-start gap-3">
            <HelpCircle className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              Email-based password reset is not enabled on this server. Signed-in users can
              update their password anytime under <strong>Settings</strong>.
            </p>
          </div>
          <div className="flex justify-end border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-[8px] bg-[#101C2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17283D]"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
