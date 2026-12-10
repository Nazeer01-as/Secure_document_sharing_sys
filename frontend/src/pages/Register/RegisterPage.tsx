import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PasswordInput } from '../../components/forms/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ensureCsrfToken, getApiErrorMessage } from '../../services/api';
import { evaluatePasswordStrength } from '../../utils/format';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  // Pre-warm Render backend & cache CSRF token while the user fills out the form
  useEffect(() => {
    ensureCsrfToken().catch(() => undefined);
  }, []);

  const strength = evaluatePasswordStrength(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (strength.score < 4) {
      setError('Use 8+ characters with uppercase, lowercase, and a number.');
      return;
    }

    setSubmitting(true);
    setSlowNotice(false);
    const slowTimer = window.setTimeout(() => setSlowNotice(true), 3000);
    try {
      await register(name, email, password);
      showToast({
        variant: 'success',
        title: 'Welcome to Vaultora',
        description: 'Your account is ready.',
      });
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      window.clearTimeout(slowTimer);
      setSubmitting(false);
      setSlowNotice(false);
    }
  }

  const barColors = [
    'bg-[#DC2626]',
    'bg-[#DC2626]',
    'bg-[#D97706]',
    'bg-[#0284C7]',
    'bg-[#16A34A]',
  ];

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
            Share sensitive documents with complete access visibility.
          </p>

          <ul className="mt-8 space-y-3 text-xs text-[#E2E8F0]">
            {[
              'bcrypt-hashed account credentials',
              'Files remain private by default',
              'Full visibility over every share and view',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#C0C7D1]/70">Vaultora · Secure Document Governance</p>
      </div>

      {/* Right form */}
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
            <h1 className="text-xl font-bold text-[#101C2C]">Create account</h1>
            <p className="mt-1 text-sm text-slate-500">Set up your Vaultora workspace access.</p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <FormField label="Full Name" htmlFor="reg-name" required>
                <Input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                />
              </FormField>

              <FormField label="Email Address" htmlFor="reg-email" required>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@company.com"
                />
              </FormField>

              <FormField label="Password" htmlFor="reg-password" required>
                <PasswordInput
                  id="reg-password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ characters"
                />
              </FormField>

              {password.length > 0 && (
                <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Strength</span>
                    <span className="font-semibold text-[#101C2C]">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= step ? barColors[strength.score] : 'bg-[#E2E8F0]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500 pt-0.5">
                    <span className={strength.checks.length ? 'text-[#16A34A] font-medium' : ''}>
                      • 8+ chars
                    </span>
                    <span className={strength.checks.upper ? 'text-[#16A34A] font-medium' : ''}>
                      • Uppercase
                    </span>
                    <span className={strength.checks.lower ? 'text-[#16A34A] font-medium' : ''}>
                      • Lowercase
                    </span>
                    <span className={strength.checks.number ? 'text-[#16A34A] font-medium' : ''}>
                      • Number
                    </span>
                  </div>
                </div>
              )}

              <FormField label="Confirm Password" htmlFor="reg-confirm" required>
                <PasswordInput
                  id="reg-confirm"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                />
              </FormField>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? slowNotice
                    ? 'Waking up server & creating account...'
                    : 'Creating Account...'
                  : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
