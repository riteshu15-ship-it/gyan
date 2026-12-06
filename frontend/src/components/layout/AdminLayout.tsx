import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Trophy,
  HelpCircle,
  Users,
  ShieldCheck,
  FileText,
  GraduationCap,
  ClipboardList,
  ArrowLeft,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
  label: string;
  path: string;
  icon: typeof LayoutDashboard;
  /** Custom "is this the active page" check; defaults to prefix match */
  match?: (pathname: string) => boolean;
}

/**
 * One layout, two workspaces:
 *  - mode="admin":  /admin/*   (admin + superAdmin) competitions, users, audit
 *  - mode="studio": /studio/*  (teacher + admin + superAdmin) quizzes & questions
 */
export function AdminLayout({ mode = 'admin' }: { mode?: 'admin' | 'studio' }) {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSuperAdmin = user?.role === 'superAdmin';
  const isModerator = user?.role === 'admin' || isSuperAdmin;

  const adminItems: NavItem[] = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard, match: (p) => p === '/admin' },
    { label: 'Competitions', path: '/admin/competitions', icon: Trophy },
    { label: 'Question Bank', path: '/admin/questions', icon: HelpCircle },
    { label: 'Quizzes', path: '/studio', icon: ClipboardList, match: () => false },
    ...(isSuperAdmin ? [{ label: 'Teachers', path: '/admin/teachers', icon: GraduationCap }] : []),
    { label: 'Users & Roles', path: '/admin/users', icon: Users },
    { label: 'Audit Trail', path: '/admin/audit-logs', icon: FileText },
  ];

  const studioItems: NavItem[] = [
    {
      label: isModerator ? 'All Quizzes' : 'My Quizzes',
      path: '/studio',
      icon: ClipboardList,
      match: (p) => p === '/studio' || p.startsWith('/studio/quizzes'),
    },
    {
      label: 'Classes',
      path: '/studio/classes',
      icon: GraduationCap,
      match: (p) => p.startsWith('/studio/classes') || p.startsWith('/studio/assignments'),
    },
    { label: 'Competitions', path: '/studio/competitions', icon: Trophy },
    { label: 'Question Bank', path: '/studio/questions', icon: HelpCircle },
    ...(isModerator ? [{ label: 'Admin Panel', path: '/admin', icon: ShieldCheck, match: () => false }] : []),
  ];

  const navItems = mode === 'admin' ? adminItems : studioItems;
  const roleLabel = mode === 'admin' ? 'Admin' : user?.role === 'teacher' ? 'Teacher' : 'Studio';
  const subtitle = mode === 'admin' ? 'Control Center' : 'Quiz Studio';

  return (
    <div className="app-bg flex">
      {/* ── DESKTOP SIDEBAR ────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-surface border-r border-line p-5 justify-between">
        <div className="space-y-6">
          {/* Logo / Admin Header */}
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-input bg-primary flex items-center justify-center text-primary-on font-bold text-lg">
              G
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-ink">
                  GYAN-26
                </span>
                <Badge variant="warning" size="sm">
                  {roleLabel}
                </Badge>
              </div>
              <p className="text-xs text-ink-muted font-medium">{subtitle}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.match
                ? item.match(location.pathname)
                : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex min-h-[44px] items-center gap-3 px-3.5 py-2.5 rounded-input text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-primary-soft text-primary'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: User & Return to Portal */}
        <div className="pt-4 border-t border-line space-y-3">
          <div className="px-2 py-1">
            <p className="text-xs font-semibold text-ink truncate">
              {user?.name}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden />
              <span className="text-xs text-ink-muted capitalize">
                {user?.role} Access
              </span>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-input text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Student App</span>
          </Link>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header Bar */}
        <div className="lg:hidden h-16 border-b border-line bg-surface px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="grid h-11 w-11 place-items-center rounded-input text-ink-muted hover:bg-surface-muted outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              aria-controls="workspace-mobile-nav"
            >
              {mobileOpen ? <X className="w-5 h-5" aria-hidden /> : <Menu className="w-5 h-5" aria-hidden />}
            </button>
            <span className="font-bold text-ink">
              GYAN-26 {roleLabel}
            </span>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex min-h-[44px] items-center text-xs text-primary font-semibold hover:underline"
          >
            Exit to App →
          </Link>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <nav id="workspace-mobile-nav" aria-label="Workspace" className="lg:hidden bg-surface border-b border-line p-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center gap-3 px-3 py-2 rounded-input text-sm font-medium text-ink-body hover:bg-surface-muted outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <item.icon className="w-4 h-4" aria-hidden />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        )}

        {/* Content Container */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
