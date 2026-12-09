import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Settings,
  Share2,
  ShieldCheck,
  Upload,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { User } from '../../types';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'DOCUMENT MANAGEMENT',
    items: [
      { to: '/documents', label: 'My Documents', icon: FileText },
      { to: '/shared', label: 'Shared With Me', icon: Share2 },
      { to: '/upload', label: 'Upload Document', icon: Upload },
    ],
  },
  {
    label: 'SECURITY CENTER',
    items: [
      { to: '/access', label: 'Access Management', icon: KeyRound },
      { to: '/audit', label: 'Audit Trail', icon: History },
      { to: '/security-events', label: 'Security Events', icon: Activity },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/admin', label: 'User Management', icon: Users, adminOnly: true },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  user: User | null;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
  onNavigate?: () => void;
}

export function Sidebar({
  user,
  collapsed,
  onToggleCollapse,
  onOpenHelp,
  onLogout,
  onNavigate,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-[#101C2C] text-[#E2E8F0] select-none">
      {/* Brand header */}
      <div className="flex h-[68px] items-center justify-between border-b border-[#17283D] px-4">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2563EB] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-white">
                TrustVault
              </span>
              <span className="block truncate text-[11px] font-medium text-[#C0C7D1]">
                Secure Document Platform
              </span>
            </div>
          )}
        </Link>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex rounded-[8px] p-1.5 text-[#C0C7D1] transition hover:bg-[#17283D] hover:text-white"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.adminOnly || user?.role === 'ADMIN'
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#C0C7D1]/70">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#2563EB] text-white shadow-xs'
                            : 'text-[#C0C7D1] hover:bg-[#17283D] hover:text-white'
                        } ${collapsed ? 'justify-center px-2' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-[#17283D] p-3 space-y-1">
        <button
          type="button"
          onClick={onOpenHelp}
          title={collapsed ? 'Help & Support' : undefined}
          className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#C0C7D1] transition hover:bg-[#17283D] hover:text-white ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Help &amp; Support</span>}
        </button>

        <NavLink
          to="/profile"
          onClick={onNavigate}
          title={collapsed ? 'User Profile' : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] font-medium transition ${
              isActive
                ? 'bg-[#2563EB] text-white'
                : 'text-[#C0C7D1] hover:bg-[#17283D] hover:text-white'
            } ${collapsed ? 'justify-center px-2' : ''}`
          }
        >
          <UserIcon className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">User Profile</span>}
        </NavLink>

        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#C0C7D1] transition hover:bg-red-950/60 hover:text-red-200 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
