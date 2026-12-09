import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { auditService } from '../../services/audit.service';
import { AuditLogEntry, User } from '../../types';
import { formatActionLabel, formatDateTime, getInitials } from '../../utils/format';
import { BreadcrumbItem, Breadcrumbs } from './Breadcrumbs';

interface HeaderProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  user: User | null;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export function Header({
  title,
  breadcrumbs,
  user,
  onOpenMobileMenu,
  onLogout,
}: HeaderProps) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentEvents, setRecentEvents] = useState<AuditLogEntry[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  async function toggleNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (next && recentEvents.length === 0) {
      setLoadingEvents(true);
      try {
        const res = await auditService.getMyActivity({ limit: 5 });
        setRecentEvents(res.logs);
      } catch {
        setRecentEvents([]);
      } finally {
        setLoadingEvents(false);
      }
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      navigate(`/documents?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/documents');
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
      {/* Left: Mobile toggle + Breadcrumb + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-[8px] border border-[#E2E8F0] p-2 text-[#101C2C] hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:block">
            <Breadcrumbs items={breadcrumbs} />
          </div>
          <p className="truncate text-sm font-bold text-[#101C2C] sm:text-base">{title}</p>
        </div>
      </div>

      {/* Center: Global document search */}
      <form
        onSubmit={handleSearchSubmit}
        className="hidden md:flex flex-1 max-w-sm items-center relative"
      >
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="search"
          aria-label="Search owned documents"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search my documents..."
          className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] pl-9 pr-3 py-1.5 text-sm text-[#101C2C] placeholder:text-slate-400 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
      </form>

      {/* Right: Security indicator + Notifications + Profile dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div
          className="hidden xl:inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6FA] px-2.5 py-1.5 text-xs font-medium text-[#101C2C]"
          title="Authenticated server-side session with CSRF protection"
        >
          <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
          <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>Session Protected</span>
        </div>

        {/* Notifications dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Recent security notifications"
            aria-expanded={notifOpen}
            className="relative rounded-[8px] border border-[#E2E8F0] bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-[#101C2C]"
          >
            <Bell className="h-4 w-4" />
          </button>

          {notifOpen && (
            <div className="tv-modal-enter absolute right-0 mt-2 w-80 rounded-[12px] border border-[#E2E8F0] bg-white shadow-xl overflow-hidden z-50">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F4F6FA] px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#101C2C]">
                  Recent Audit Activity
                </span>
                <Link
                  to="/security-events"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                {loadingEvents ? (
                  <p className="p-4 text-xs text-slate-500">Loading recent events...</p>
                ) : recentEvents.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">No recent audit events recorded.</p>
                ) : (
                  recentEvents.map((ev) => (
                    <div key={ev.id} className="px-4 py-2.5 text-xs">
                      <p className="font-semibold text-[#101C2C]">{formatActionLabel(ev.action)}</p>
                      <p className="truncate text-slate-600 mt-0.5">
                        {ev.document?.originalFilename || ev.actor.email}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatDateTime(ev.timestamp)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="User profile menu"
            className="flex items-center gap-2.5 rounded-[8px] border border-[#E2E8F0] bg-white px-2 py-1.5 transition hover:bg-slate-50"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#17283D] text-xs font-bold text-white">
              {user ? getInitials(user.name) : 'U'}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="max-w-[120px] truncate text-xs font-semibold text-[#101C2C]">
                {user?.name}
              </p>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                {user?.role}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="tv-modal-enter absolute right-0 mt-2 w-56 rounded-[12px] border border-[#E2E8F0] bg-white py-1.5 shadow-xl z-50">
              <div className="border-b border-[#E2E8F0] px-4 py-2.5">
                <p className="truncate text-xs font-semibold text-[#101C2C]">{user?.name}</p>
                <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#F4F6FA] hover:text-[#101C2C]"
              >
                <UserIcon className="h-3.5 w-3.5" />
                User Profile
              </Link>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#F4F6FA] hover:text-[#101C2C]"
              >
                <Settings className="h-3.5 w-3.5" />
                Settings
              </Link>
              <div className="my-1 border-t border-[#E2E8F0]" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
