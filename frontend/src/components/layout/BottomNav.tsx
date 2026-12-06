import { NavLink } from 'react-router-dom';
import { ClipboardList, Home, Swords, Trophy, User, Users, type LucideIcon } from 'lucide-react';
import { useFeatures } from '@/hooks/useFeatures';
import { cn } from '@/lib/utils';

interface BottomItem {
  to: string;
  label: string;
  Icon: LucideIcon;
}

const home: BottomItem = { to: '/dashboard', label: 'Home', Icon: Home };
const compete: BottomItem = { to: '/competitions', label: 'Compete', Icon: Swords };
const quizzes: BottomItem = { to: '/quizzes', label: 'Quizzes', Icon: ClipboardList };
const teams: BottomItem = { to: '/teams', label: 'Teams', Icon: Users };
const ranks: BottomItem = { to: '/leaderboard', label: 'Ranks', Icon: Trophy };
const profile: BottomItem = { to: '/profile', label: 'Profile', Icon: User };

/** Docked bottom navigation, phones and tablets only (hidden from `md` up). */
export function BottomNav() {
  const { features } = useFeatures();
  const items = [home, compete, quizzes, ...(features.teams ? [teams] : []), ranks, profile];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-1">
        {items.map(({ to, label, Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-medium outline-none transition-colors focus-visible:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                  isActive ? 'text-primary' : 'text-ink-muted hover:text-ink'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-primary" aria-hidden />}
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
