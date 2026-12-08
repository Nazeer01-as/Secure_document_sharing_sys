import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileCheck2,
  History,
  Lock,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#070E1D] text-white">
      <header className="border-b border-slate-800/80 bg-[#070E1D]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">TrustVault</span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300 mb-6">
            <Lock className="h-3.5 w-3.5" />
            Backend-Enforced Confidential Document Sharing
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Zero-Trust Document Sharing With Immediate Revocation
          </h1>
          <p className="mt-5 text-base text-slate-300 sm:text-lg leading-relaxed">
            TrustVault protects sensitive files inside private storage streamed strictly through
            authenticated backend endpoints. Every view, download, share, and revocation is
            verified against PostgreSQL and recorded in a hash-chained, append-only audit trail.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              {user ? 'Go to Dashboard' : 'Create Secure Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
            >
              Sign In to Vault
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Private By Default</h3>
            <p className="mt-2 text-sm text-slate-400">
              Files never expose public or signed bucket URLs. Every request verifies session and
              ownership on the server.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">VIEW vs. DOWNLOAD</h3>
            <p className="mt-2 text-sm text-slate-400">
              Granular permissions enforced on separate server endpoints. VIEW-only users are blocked
              from downloading via API.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <ShieldOff className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Instant Revocation</h3>
            <p className="mt-2 text-sm text-slate-400">
              Revoking access updates PostgreSQL immediately—all subsequent view and download
              requests fail on the next call.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <History className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Tamper-Evident Audit</h3>
            <p className="mt-2 text-sm text-slate-400">
              Append-only database triggers and SHA-256 hash chaining detect any unauthorized
              historical modification.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
