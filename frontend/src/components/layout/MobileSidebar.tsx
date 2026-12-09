import { useEffect } from 'react';
import { X } from 'lucide-react';
import { User } from '../../types';
import { Sidebar } from './Sidebar';

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onOpenHelp: () => void;
  onLogout: () => void;
}

export function MobileSidebar({
  open,
  onClose,
  user,
  onOpenHelp,
  onLogout,
}: MobileSidebarProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
      <div
        className="fixed inset-0 bg-[#101C2C]/65 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 flex w-[260px] max-w-[85vw] flex-col bg-[#101C2C] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute right-3 top-4 z-20 rounded-[8px] p-1.5 text-[#C0C7D1] hover:bg-[#17283D] hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
        <Sidebar
          user={user}
          collapsed={false}
          onOpenHelp={() => {
            onClose();
            onOpenHelp();
          }}
          onLogout={() => {
            onClose();
            onLogout();
          }}
          onNavigate={onClose}
        />
      </div>
    </div>
  );
}
