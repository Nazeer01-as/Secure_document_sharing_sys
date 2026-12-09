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
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#17283D] bg-[#101C2C] text-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight">TrustVault</span>
              <span className="hidden sm:block text-[10px] font-medium text-[#C0C7D1]">
                Secure Document Platform
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#C0C7D1]">
            <a href="#why-trustvault" className="hover:text-white transition-colors">
              Why TrustVault
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#security-features" className="hover:text-white transition-colors">
              Security Guarantees
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Command Center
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

      {/* Hero Section */}
      <section className="bg-[#101C2C] text-white border-b border-[#17283D]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-[8px] border border-[#2563EB]/40 bg-[#17283D] px-3 py-1.5 text-xs font-semibold text-[#DBEAFE]">
                <Lock className="h-3.5 w-3.5 text-[#2563EB]" />
                Enterprise Document Governance &amp; Access Control
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.12]">
                Your Documents. Your Control. Your Security.
              </h1>

              <p className="text-base text-[#C0C7D1] leading-relaxed max-w-xl">
                Securely share confidential documents, control access permissions, and maintain
                complete visibility over every interaction.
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

              <div className="grid grid-cols-3 gap-4 border-t border-[#17283D] pt-6 text-xs">
                <div>
                  <p className="font-semibold text-white">Private By Default</p>
                  <p className="text-[#C0C7D1] mt-0.5">No public bucket URLs</p>
                </div>
                <div>
                  <p className="font-semibold text-white">Instant Revocation</p>
                  <p className="text-[#C0C7D1] mt-0.5">Live PostgreSQL checks</p>
                </div>
                <div>
                  <p className="font-semibold text-white">SHA-256 Audit Chain</p>
                  <p className="text-[#C0C7D1] mt-0.5">Append-only DB triggers</p>
                </div>
              </div>
            </div>

            {/* Product Command Center Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-[14px] border border-[#C0C7D1]/20 bg-[#17283D] p-3 shadow-2xl">
                <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] overflow-hidden text-[#101C2C]">
                  {/* Mock window bar */}
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                      <span className="text-xs font-bold text-[#101C2C]">
                        Security Command Center
                      </span>
                    </div>
                    <span className="rounded-[6px] bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                      Platform Preview
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Preview metric cards */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Secure Vault
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#101C2C]">Private Storage</p>
                      </div>
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Permission Model
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#2563EB]">VIEW / DOWNLOAD</p>
                      </div>
                      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Audit Ledger
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#16A34A]">Hash-Chained</p>
                      </div>
                    </div>

                    {/* Preview access control table */}
                    <div className="rounded-[8px] border border-[#E2E8F0] bg-white overflow-hidden">
                      <div className="border-b border-[#E2E8F0] bg-[#F4F6FA] px-3 py-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#101C2C]">
                          Access Control &amp; Audit Matrix
                        </span>
                        <span className="text-[10px] text-slate-500">Server-Enforced</span>
                      </div>
                      <div className="divide-y divide-[#E2E8F0] text-xs">
                        <div className="flex items-center justify-between px-3 py-2">
                          <span className="font-medium">Q4_Board_Minutes.pdf</span>
                          <span className="inline-flex items-center gap-1 rounded bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                            <Eye className="h-3 w-3" /> VIEW ONLY
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2">
                          <span className="font-medium">Vendor_NDA_Signed.docx</span>
                          <span className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                            <Download className="h-3 w-3" /> DOWNLOAD
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2">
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

      {/* Section 1: Why TrustVault */}
      <section id="why-trustvault" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
            Why TrustVault?
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101C2C] sm:text-3xl">
            Built for strict server-side authorization, not link-based guesswork
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Traditional cloud folders leak data through public links, long-lived signed URLs,
            and client-side UI checks. TrustVault enforces every security boundary inside
            Express and PostgreSQL before a single byte is streamed.
          </p>
        </div>

        {/* Sections 2–5 */}
        <div id="capabilities" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#101C2C]">
              Secure Document Sharing
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Every uploaded file defaults to private and is validated by binary magic-byte
              signature before entering private storage.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#101C2C]">
              Granular Permission Control
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Assign explicit VIEW or DOWNLOAD permissions per recipient. Separate API endpoints
              reject unauthorized download attempts with HTTP 403.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-amber-50 text-[#D97706]">
              <ShieldOff className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#101C2C]">
              Immediate Access Revocation
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Revoking a recipient updates PostgreSQL immediately and streams with no-store
              headers so old bookmarks and tokens fail on the next request.
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-green-50 text-[#16A34A]">
              <History className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#101C2C]">
              Tamper-Evident Audit Trail
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Every action is recorded in an append-only SHA-256 hash chain guarded by
              PostgreSQL BEFORE UPDATE and BEFORE DELETE triggers.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: How It Works */}
      <section id="how-it-works" className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101C2C]">
              End-to-end confidential document workflow
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#101C2C] text-xs font-bold text-white">
                  01
                </span>
                <Upload className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Upload &amp; Isolate</h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Upload PDF, Word, text, or image documents. The server inspects magic bytes,
                assigns an internal UUID key, and locks access to your account.
              </p>
            </div>

            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#101C2C] text-xs font-bold text-white">
                  02
                </span>
                <KeyRound className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Assign &amp; Stream</h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Share with registered recipients using VIEW or DOWNLOAD permissions. All file
                bytes stream exclusively through authenticated backend endpoints.
              </p>
            </div>

            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F4F6FA] p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#101C2C] text-xs font-bold text-white">
                  03
                </span>
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                <h3 className="text-sm font-semibold text-[#101C2C]">Revoke &amp; Verify</h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Revoke permissions at any instant and run live SHA-256 hash-chain verification
                across your entire document governance history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Security Features */}
      <section id="security-features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[14px] border border-[#17283D] bg-[#101C2C] p-8 sm:p-10 text-white">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB]">
                Security Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Hardened against OWASP access-control &amp; tampering risks
              </h2>
              <p className="mt-3 text-sm text-[#C0C7D1] leading-relaxed">
                Designed around strict server verification, HTTP-only session cookies, and
                immutable cryptographic audit trails.
              </p>
            </div>

            <div className="lg:col-span-7 grid gap-3 sm:grid-cols-2 text-xs">
              {[
                'Opaque 32-byte server-side DB sessions (SHA-256 hashed)',
                'Signed double-submit CSRF tokens + CORS origin allowlisting',
                'bcrypt password hashing & login rate limiting',
                'Parameterized Prisma queries against SQL injection',
                'Database triggers blocking UPDATE/DELETE on audit_logs',
                'Zero client-side authorization or localStorage tokens',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 rounded-[8px] border border-[#17283D] bg-[#17283D]/70 p-3.5"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span className="text-[#E2E8F0]">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-[#101C2C]">
            <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
            TrustVault — Enterprise Security Command Center
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[#2563EB]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#2563EB]">
              Register
            </Link>
            <span>HTTP-Only Sessions · Append-Only Audit</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
