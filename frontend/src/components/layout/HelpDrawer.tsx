import * as Dialog from '@radix-ui/react-dialog';
import { Clock, Lock, Swords, ClipboardList, Target, Trophy, Users, X, Zap, type LucideIcon } from 'lucide-react';
import { useFeatures } from '@/hooks/useFeatures';

interface HelpSection {
  Icon: LucideIcon;
  title: string;
  points: string[];
}

/** Short FAQ shown from the Help button; replaces the old standalone /instructions page. */
export const HELP_SECTIONS: HelpSection[] = [
  {
    Icon: Swords,
    title: 'Competitions and quizzes',
    points: [
      'Competitions are scheduled, timed events. Everyone gets the same questions and is ranked on a leaderboard.',
      'Quizzes are practice sets from teachers or the library that you can play on your own, any time.',
    ],
  },
  {
    Icon: Clock,
    title: 'Timing',
    points: [
      'Every question has a timer kept by the server. The countdown on your screen follows the server clock.',
      'Answers sent after the deadline are not accepted. If you disconnect, the timer keeps running, so reconnect to carry on.',
    ],
  },
  {
    Icon: Lock,
    title: 'Answers',
    points: [
      'An answer is locked as soon as you submit it.',
      'Correct answers are shown only after the question closes.',
    ],
  },
  {
    Icon: Zap,
    title: 'Scoring',
    points: [
      'A correct answer earns base points. A speed bonus may be added using the server-recorded response time.',
      'Wrong or unanswered questions score 0. Accuracy is correct answers divided by total questions.',
    ],
  },
  {
    Icon: Trophy,
    title: 'Ranking and ties',
    points: [
      'Players are ranked by score. A tie is broken by the competition’s tie-break rule.',
      'Ranks are provisional until the competition is marked Completed.',
    ],
  },
  {
    Icon: Target,
    title: 'Fair play',
    points: [
      'Only one active connection per account is allowed. A new login replaces the old one.',
      'Repeated disconnects are logged as a suspicious-activity signal.',
    ],
  },
];

const TEAM_SECTION: HelpSection = {
  Icon: Users,
  title: 'Teams',
  points: [
    'A team can register only when its member count equals the competition team size.',
    'A player can be in one team per competition. Only the leader can start the game.',
  ],
};

export function HelpDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { features } = useFeatures();
  const sections = features.teams ? [HELP_SECTIONS[0], TEAM_SECTION, ...HELP_SECTIONS.slice(1)] : HELP_SECTIONS;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/60" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-md flex-col border-l border-line bg-surface shadow-popover focus:outline-none"
          aria-describedby="help-drawer-desc"
        >
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold text-ink">Help and FAQ</Dialog.Title>
              <Dialog.Description id="help-drawer-desc" className="mt-0.5 text-sm text-ink-muted">
                The rules in short. Each competition page lists its own rules too.
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="grid h-11 w-11 shrink-0 place-items-center rounded-input text-ink-muted outline-none transition-colors hover:bg-surface-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Close help"
            >
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {sections.map(({ Icon, title, points }) => (
              <section key={title} aria-labelledby={`help-${title}`} className="space-y-2">
                <h3 id={`help-${title}`} className="flex items-center gap-2 text-base font-semibold text-ink">
                  <Icon className="h-5 w-5 text-primary" aria-hidden />
                  {title}
                </h3>
                <ul className="space-y-2 text-sm text-ink-body">
                  {points.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <p className="flex items-center gap-2 text-xs text-ink-muted">
              <ClipboardList className="h-4 w-4" aria-hidden />
              Teachers can add their own instructions to each quiz.
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
