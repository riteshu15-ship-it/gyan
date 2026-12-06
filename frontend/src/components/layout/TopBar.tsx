import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, GraduationCap, HelpCircle, History, LogOut, Moon, Shield, Sparkles, Sun, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useFeatures } from '@/hooks/useFeatures';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

const baseLinks = [
  { to: '/dashboard', label: 'Home' },
  { to: '/competitions', label: 'Compete' },
  { to: '/quizzes', label: 'Quizzes' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/certificates', label: 'Certificates' },
];
const teamsLink = { to: '/teams', label: 'Teams' };

/**
 * Sticky top bar. On phones only the brand and actions show
 * (primary navigation moves to the bottom bar).
 */
export function TopBar({ onOpenHelp }: { onOpenHelp: () => void }) {
  const { user, logout } = useAuth();
  const { features } = useFeatures();
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const isAdmin = user?.role === 'admin' || user?.role === 'superAdmin';
  const isStaff = isAdmin || user?.role === 'teacher';

  const links = features.teams ? [...baseLinks.slice(0, 3), teamsLink, ...baseLinks.slice(3)] : baseLinks;

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('gyan_theme', next ? 'dark' : 'light');
    setIsDark(next);
  };

  const iconBtn =
    'relative grid h-11 w-11 place-items-center rounded-input text-ink-muted outline-none transition-colors ' +
    'hover:bg-surface-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-primary';

  const menuItems = [
    { to: '/profile', label: 'My Profile', Icon: UserIcon },
    { to: '/my-results', label: 'My results', Icon: History },
    ...(features.donations ? [{ to: '/support', label: 'Support GYAN-26', Icon: Sparkles }] : []),
    ...(isStaff ? [{ to: '/studio', label: 'Quiz Studio', Icon: GraduationCap }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Panel', Icon: Shield }] : []),
  ];

  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/dashboard" className="flex items-center gap-2.5 rounded-input pr-2 outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="grid h-9 w-9 place-items-center rounded-input bg-primary text-base font-bold text-primary-on">G</span>
          <span className="text-lg font-bold tracking-tight text-ink">
            GYAN<span className="text-primary">-26</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  'rounded-input px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isActive ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" onClick={onOpenHelp} className={iconBtn} aria-label="Help and FAQ">
            <HelpCircle className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className={iconBtn}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
          </button>

          <Link to="/notifications" className={iconBtn} aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}>
            <Bell className="h-5 w-5" aria-hidden />
            {unread > 0 && (
              <span className="absolute right-1 top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-danger px-1 text-xs font-semibold leading-none text-danger-on ring-2 ring-surface">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </Link>

          {user && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="ml-1 grid h-11 w-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label="Account menu"
                >
                  <Avatar name={user.name} src={user.photo} size="sm" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={10} className="glass-nav z-50 w-64 rounded-card p-2 text-sm">
                  <div className="px-3 py-2">
                    <p className="truncate font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      <Badge variant="info" size="sm">{user.educationLevel}</Badge>
                      {user.role !== 'player' && <Badge variant="warning" size="sm">{user.role}</Badge>}
                    </div>
                  </div>
                  <DropdownMenu.Separator className="my-1 h-px bg-line" />
                  {menuItems.map(({ to, label, Icon }) => (
                    <DropdownMenu.Item key={to} asChild>
                      <Link to={to} className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-input px-3 text-ink-body outline-none data-[highlighted]:bg-primary-soft data-[highlighted]:text-primary">
                        <Icon className="h-4 w-4 text-primary" aria-hidden />
                        {label}
                      </Link>
                    </DropdownMenu.Item>
                  ))}
                  <DropdownMenu.Separator className="my-1 h-px bg-line" />
                  <DropdownMenu.Item
                    onSelect={async () => {
                      await logout();
                      navigate('/auth');
                    }}
                    className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-input px-3 text-danger-text outline-none data-[highlighted]:bg-danger-soft"
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                    Log Out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
      </div>
    </header>
  );
}
