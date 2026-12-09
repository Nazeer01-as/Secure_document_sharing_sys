import { ReactNode, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { BreadcrumbItem } from './Breadcrumbs';
import { Header } from './Header';
import { MobileSidebar } from './MobileSidebar';
import { Sidebar } from './Sidebar';

interface RouteMeta {
  title: string;
  breadcrumbs: BreadcrumbItem[];
}

function resolveRouteMeta(pathname: string): RouteMeta {
  if (pathname === '/dashboard') {
    return {
      title: 'Security Command Center',
      breadcrumbs: [{ label: 'Overview' }, { label: 'Dashboard' }],
    };
  }
  if (pathname === '/documents') {
    return {
      title: 'My Documents',
      breadcrumbs: [{ label: 'Document Management' }, { label: 'My Documents' }],
    };
  }
  if (pathname === '/shared') {
    return {
      title: 'Shared With Me',
      breadcrumbs: [{ label: 'Document Management' }, { label: 'Shared With Me' }],
    };
  }
  if (pathname === '/upload') {
    return {
      title: 'Upload Document',
      breadcrumbs: [{ label: 'Document Management' }, { label: 'Upload Document' }],
    };
  }
  if (pathname.endsWith('/audit') && pathname.startsWith('/documents/')) {
    return {
      title: 'Document Audit History',
      breadcrumbs: [
        { label: 'My Documents', to: '/documents' },
        { label: 'Document Audit' },
      ],
    };
  }
  if (pathname.startsWith('/documents/')) {
    return {
      title: 'Secure Document Viewer',
      breadcrumbs: [
        { label: 'My Documents', to: '/documents' },
        { label: 'Document Viewer' },
      ],
    };
  }
  if (pathname === '/access') {
    return {
      title: 'Access Management',
      breadcrumbs: [{ label: 'Security Center' }, { label: 'Access Management' }],
    };
  }
  if (pathname === '/audit') {
    return {
      title: 'Audit & Activity Trail',
      breadcrumbs: [{ label: 'Security Center' }, { label: 'Audit Trail' }],
    };
  }
  if (pathname === '/security-events') {
    return {
      title: 'Security Events',
      breadcrumbs: [{ label: 'Security Center' }, { label: 'Security Events' }],
    };
  }
  if (pathname === '/profile') {
    return {
      title: 'User Profile',
      breadcrumbs: [{ label: 'Account' }, { label: 'User Profile' }],
    };
  }
  if (pathname === '/settings') {
    return {
      title: 'Settings',
      breadcrumbs: [{ label: 'Administration' }, { label: 'Settings' }],
    };
  }
  if (pathname === '/admin') {
    return {
      title: 'Administrator Console',
      breadcrumbs: [{ label: 'Administration' }, { label: 'User Management' }],
    };
  }
  return {
    title: 'TrustVault',
    breadcrumbs: [{ label: 'Workspace' }],
  };
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const meta = useMemo(() => resolveRouteMeta(location.pathname), [location.pathname]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#101C2C] flex">
      {/* Desktop fixed collapsible sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col transition-all duration-200 z-40 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-[250px]'
        }`}
      >
        <Sidebar
          user={user}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onOpenHelp={() => setHelpOpen(true)}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile slide-out drawer */}
      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
        onOpenHelp={() => setHelpOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main content shell */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[250px]'
        }`}
      >
        <Header
          title={meta.title}
          breadcrumbs={meta.breadcrumbs}
          user={user}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Help & Support Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="TrustVault Security & Support"
        subtitle="Enterprise Document Governance Reference"
      >
        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex items-start gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F4F6FA] p-4">
            <ShieldCheck className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#101C2C]">Backend-Enforced Access Control</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Every view, download, share, and revocation check is validated against live
                PostgreSQL permissions on the server. Revoking a user&apos;s access blocks
                all subsequent API calls immediately.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-[10px] border border-[#E2E8F0] bg-white p-4">
            <Lock className="h-5 w-5 text-[#16A34A] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#101C2C]">Supported Document Formats</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                PDF, DOC, DOCX, TXT, PNG, and JPG up to 10 MB. Uploaded files undergo
                server-side binary magic-byte inspection before storage.
              </p>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 text-xs text-slate-500 flex items-center justify-between">
            <span>TrustVault Enterprise Platform v1.0</span>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="rounded-[8px] bg-[#101C2C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#17283D]"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
