import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LayoutTemplate,
  Users,
  FileText,
  CreditCard,
  Wallet,
  Settings,
  ClipboardList,
  ArrowLeft,
  ShieldCheck,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { acquireBodyScrollLock } from '../../utils/modalA11y';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Analytics', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Templates CMS', to: '/admin/templates', icon: LayoutTemplate },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Resumes', to: '/admin/resumes', icon: FileText },
  { label: 'Gateways & Billing', to: '/admin/billing', icon: Wallet },
  { label: 'Plans', to: '/admin/plans', icon: CreditCard },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ClipboardList },
];

function resolvePageTitle(pathname: string): string {
  if (pathname === '/admin') return 'Analytics';
  if (pathname.startsWith('/admin/templates/')) return 'Template Editor';
  if (pathname.startsWith('/admin/templates')) return 'Templates CMS';
  if (pathname.startsWith('/admin/users/')) return 'User Detail';
  if (pathname.startsWith('/admin/users')) return 'Users';
  if (pathname.startsWith('/admin/resumes/')) return 'Resume Detail';
  if (pathname.startsWith('/admin/resumes')) return 'Resumes';
  if (pathname.startsWith('/admin/billing')) return 'Gateways & Billing';
  if (pathname.startsWith('/admin/plans')) return 'Subscription Plans';
  if (pathname.startsWith('/admin/settings')) return 'Settings';
  if (pathname.startsWith('/admin/audit-logs')) return 'Audit Logs';
  return 'Admin Control Center';
}

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const release = acquireBodyScrollLock();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      release();
      document.removeEventListener('keydown', handleEsc);
    };
  }, [sidebarOpen]);

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate('/login');
  };

  const pageTitle = resolvePageTitle(location.pathname);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-dark ${
                isActive
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex">
      {/* Sticky Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:sticky lg:top-0 lg:h-[100dvh] bg-ink text-white flex-shrink-0 border-r border-white/10">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-white/10 flex-shrink-0">
          <div className="w-8 h-8 rounded-control bg-accent flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight truncate">ResumeBuildr CMS</div>
            <div className="text-[11px] text-white/60 capitalize">
              {user?.role?.replace('_', ' ') || 'Admin'}
            </div>
          </div>
        </div>

        {renderNavLinks()}

        <div className="p-3 border-t border-white/10 space-y-1 flex-shrink-0">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-control text-sm text-white/75 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to App</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-control text-sm text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-ink/55 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-ink text-white flex flex-col z-10 h-full">
            <div className="h-16 flex items-center justify-between px-5 border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-control bg-accent flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-sm truncate">ResumeBuildr CMS</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-control flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            <div className="p-3 border-t border-white/10 space-y-1 flex-shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <Link
                to="/dashboard"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-control text-sm text-white/75 hover:bg-white/10 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to App</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-control text-sm text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface border-b border-border-ui px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink-subtle hover:bg-canvas"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-ink truncate">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent border border-accent/20 capitalize">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role?.replace('_', ' ') || 'admin'}
            </span>
            <span className="text-sm text-ink font-medium hidden sm:inline truncate max-w-[200px]">
              {user?.fullName || user?.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
