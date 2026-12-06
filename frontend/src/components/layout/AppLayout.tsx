import { useState } from 'react';
import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { HelpDrawer } from './HelpDrawer';

export function AppLayout() {
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [helpOpen, setHelpOpen] = useState(false);
  // The live game screen is distraction-free: no site navigation at all.
  const isGameScreen = pathname.startsWith('/game/');

  // The old /instructions URL redirects to /dashboard?help=1, which opens the drawer
  const helpRequested = searchParams.get('help') === '1';
  const showHelp = helpOpen || helpRequested;
  const handleHelpChange = (open: boolean) => {
    setHelpOpen(open);
    if (!open && helpRequested) {
      const next = new URLSearchParams(searchParams);
      next.delete('help');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <div className="app-bg flex flex-col">
      {!isGameScreen && <TopBar onOpenHelp={() => setHelpOpen(true)} />}
      <main
        className={
          isGameScreen
            ? 'flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4'
            : // extra bottom padding so content clears the docked bottom bar on phones
              'flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-10'
        }
      >
        <Outlet />
      </main>
      {!isGameScreen && (
        <footer className="hidden md:block px-6 pb-6 text-center text-xs text-ink-muted">
          © 2026 GYAN-26 · Kaun Banega Gyanwan Vivekvan Gunwan · Junior KG se PhD Tak ·{' '}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy</Link> ·{' '}
          <Link to="/terms" className="underline underline-offset-2 hover:text-ink">Terms</Link>
        </footer>
      )}
      {!isGameScreen && <BottomNav />}
      <HelpDrawer open={showHelp} onOpenChange={handleHelpChange} />
    </div>
  );
}
