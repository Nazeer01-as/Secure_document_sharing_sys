import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { FormField } from '../../components/forms/FormField';
import { Input } from '../../components/forms/Input';
import { PasswordInput } from '../../components/forms/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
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

  const strength = evaluatePasswordStrength(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (strength.score < 4) {
      setError('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      showToast({
        variant: 'success',
        title: 'Account Created',
        description: 'Your secure server-side session is active.',
      });
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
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
              <span className="block text-lg font-bold tracking-tight">TrustVault</span>
              <span className="block text-xs text-[#C0C7D1]">Secure Document Platform</span>
            </div>
          </Link>

          <h2 className="mt-12 text-3xl font-bold tracking-tight leading-snug">
            Create Your Verified Vault Account
          </h2>
          <p className="mt-3 text-sm text-[#C0C7D1] leading-relaxed">
            Every account receives isolated private storage, strict server-enforced sharing
            controls, and an auditable activity ledger.
          </p>

          <ul className="mt-8 space-y-3 text-xs text-[#E2E8F0]">
            {[
              'Passwords hashed with bcrypt before storage',
              'Default USER role enforced server-side (mass-assignment safe)',
              'Files private by default until explicitly shared',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#C0C7D1]/70">
          TrustVault Document Governance · Blue &amp; Silver Command Center
        </p>
      </div>

      {/* Right registration form */}
      <div className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-[#101C2C]">TrustVault</span>
            </Link>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-[#101C2C]">Create your secure account</h1>
            <p className="mt-1 text-sm text-slate-500">
              All fields are validated both client-side and on the server.
            </p>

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
                  placeholder="Minimum 8 characters"
                />
              </FormField>

              {password.length > 0 && (
                <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">Password Strength</span>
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
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 pt-1">
                    <span className={strength.checks.length ? 'text-[#16A34A] font-medium' : ''}>
                      • 8+ characters
                    </span>
                    <span className={strength.checks.upper ? 'text-[#16A34A] font-medium' : ''}>
                      • Uppercase (A–Z)
                    </span>
                    <span className={strength.checks.lower ? 'text-[#16A34A] font-medium' : ''}>
                      • Lowercase (a–z)
                    </span>
                    <span className={strength.checks.number ? 'text-[#16A34A] font-medium' : ''}>
                      • Number (0–9)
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
                  placeholder="Re-enter your password"
                />
              </FormField>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-sm text-slate-600">
              Already registered?{' '}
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
