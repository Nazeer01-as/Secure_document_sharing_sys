import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  History,
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldOff,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#101C2C]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#17283D] bg-[#101C2C] text-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight">Vaultora</span>
              <span className="hidden sm:block text-[10px] font-medium text-[#C0C7D1]">
                Secure Document Governance
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#C0C7D1]">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-white transition-colors">
              Workflow
            </a>
            <a href="#security" className="hover:text-white transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-[8px] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] transition hover:bg-[#17283D] hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-[#101C2C] text-white border-b border-[#17283D]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-[8px] border border-[#2563EB]/40 bg-[#17283D] px-3 py-1.5 text-xs font-medium text-[#DBEAFE]">
                <Lock className="h-3.5 w-3.5 text-[#2563EB]" />
                Secure Document Governance Platform
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.12]">
                Your Documents. Your Control. Your Security.
              </h1>

              <p className="text-base text-[#C0C7D1] leading-relaxed max-w-lg">
                Share sensitive files with granular permissions, instant revocation, and a
                tamper-evident audit trail.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-[8px] bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-[8px] border border-[#C0C7D1]/30 bg-[#17283D] px-6 py-3 text-sm font-semibold text-white transition hover:border-[#C0C7D1]/60"
                >
                  Sign In
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#17283D] pt-6 text-xs text-[#C0C7D1]">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                  Private by Default
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                  Instant Revocation
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0284C7]" />
                  SHA-256 Audit Chain
                </span>
              </div>
            </div>

            {/* Clean Command Center Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-[14px] border border-[#C0C7D1]/20 bg-[#17283D] p-3 shadow-2xl">
                <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] overflow-hidden text-[#101C2C]">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                      <span className="text-xs font-bold text-[#101C2C]">Vaultora Workspace</span>
                    </div>
                    <span className="rounded-[6px] bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                      Preview
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Storage
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#101C2C]">Private</p>
                      </div>
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Access
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#2563EB]">Role-Checked</p>
                      </div>
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Ledger
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#16A34A]">Hash-Chained</p>
                      </div>
                    </div>

                    <div className="rounded-[8px] border border-[#E2E8F0] bg-white overflow-hidden">
                      <div className="border-b border-[#E2E8F0] bg-[#F4F6FA] px-3 py-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#101C2C]">
                          Access Policy
                        </span>
                        <span className="text-[10px] text-slate-500">Live Enforcement</span>
                      </div>
                      <div className="divide-y divide-[#E2E8F0] text-xs">
                        <div className="flex items-center justify-between px-3 py-2.5">
                          <span className="font-medium">Q4_Board_Minutes.pdf</span>
                          <span className="inline-flex items-center gap-1 rounded bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                            <Eye className="h-3 w-3" /> VIEW
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2.5">
                          <span className="font-medium">Vendor_NDA_Signed.docx</span>
                          <span className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                            <Download className="h-3 w-3" /> DOWNLOAD
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2.5">
                          <span className="font-medium">M&amp;A_Financials.pdf</span>
                          <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706]">
                            <ShieldOff className="h-3 w-3" /> REVOKED
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
            Why Vaultora
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101C2C] sm:text-3xl">
            Built for server-enforced confidentiality
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#101C2C]">Private Sharing</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Files remain private by default with zero public storage links.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#101C2C]">Granular Permissions</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Assign VIEW or DOWNLOAD access enforced on separate API routes.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-amber-50 text-[#D97706]">
              <ShieldOff className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#101C2C]">Instant Revocation</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Revoke recipient access immediately on the very next request.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-green-50 text-[#16A34A]">
              <History className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#101C2C]">Tamper-Evident Audit</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Append-only SHA-256 hash chain protected at the database layer.
            </p>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
                How It Works
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#101C2C]">
                Three simple steps
              </h2>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#101C2C] text-xs font-bold text-white">
                  01
                </span>
                <Upload className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Upload Privately</h3>
              </div>
              <p className="mt-2.5 text-xs text-slate-600">
                Upload PDF, Word, text, or image files validated on the server.
              </p>
            </div>

            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#101C2C] text-xs font-bold text-white">
                  02
                </span>
                <KeyRound className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Grant Access</h3>
              </div>
              <p className="mt-2.5 text-xs text-slate-600">
                Share with registered users using VIEW or DOWNLOAD permissions.
              </p>
            </div>

            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#101C2C] text-xs font-bold text-white">
                  03
                </span>
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Revoke &amp; Audit</h3>
              </div>
              <p className="mt-2.5 text-xs text-slate-600">
                Revoke permissions anytime and verify the audit hash chain.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Summary */}
      <section id="security" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[14px] border border-[#17283D] bg-[#101C2C] p-8 text-white">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
                Security Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold">Zero-trust backend enforcement</h2>
              <p className="mt-2 text-sm text-[#C0C7D1]">
                Every permission check runs on the server before streaming a single byte.
              </p>
            </div>

            <div className="lg:col-span-7 grid gap-3 sm:grid-cols-2 text-xs">
              {[
                'Server-side PostgreSQL sessions',
                'HTTP-only cookies & CSRF protection',
                'Binary magic-byte upload checks',
                'Authorized backend file streaming',
                'Append-only DB audit triggers',
                'SHA-256 hash-chain verification',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-[8px] border border-[#17283D] bg-[#17283D]/70 px-3.5 py-3"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                  <span className="text-[#E2E8F0]">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-[#101C2C]">
            <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
            Vaultora
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[#2563EB]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#2563EB]">
              Get Started
            </Link>
            <span>Secure Document Governance Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
