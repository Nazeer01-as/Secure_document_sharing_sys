import { LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/format';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">User Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your verified TrustVault identity and server-side session configuration.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1528] text-white">
            <UserIcon className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <dl className="grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Account ID
            </dt>
            <dd className="mt-1 font-mono text-xs text-slate-800 break-all">{user?.id}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">Role</dt>
            <dd className="mt-1">
              <span className="inline-flex rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/20">
                {user?.role}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Member Since
            </dt>
            <dd className="mt-1 text-slate-800">
              {user?.createdAt ? formatDateTime(user.createdAt) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Session Security
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
              <ShieldCheck className="h-4 w-4" />
              HttpOnly Server-Side Session + CSRF Active
            </dd>
          </div>
        </dl>

        <div className="border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            Terminate Current Session
          </button>
        </div>
      </div>
    </div>
  );
}
