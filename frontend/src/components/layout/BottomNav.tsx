import { NavLink } from 'react-router-dom';
import { ClipboardList, Home, Swords, Trophy, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { to: '/dashboard', label: 'Home', Icon: Home },
  { to: '/competitions', label: 'Compete', Icon: Swords },
  { to: '/quizzes', label: 'Quizzes', Icon: ClipboardList },
  { to: '/teams', label: 'Teams', Icon: Users },
  { to: '/leaderboard', label: 'Ranks', Icon: Trophy },
  { to: '/profile', label: 'Profile', Icon: User },
];

/** Docked bottom navigation — phones/tablets only (hidden from `md` up). */
export function BottomNav() {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0a1020]/90"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-1">
        {items.map(({ to, label, Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors outline-none focus-visible:bg-slate-900/5',
                  isActive
                    ? 'text-electric-600 dark:text-sky-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-electric-600 dark:bg-sky-300" aria-hidden />}
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
