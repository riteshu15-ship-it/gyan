import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Play } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { percent } from '@/lib/quiz';
import api from '@/config/api';
import type { SoloHistoryItem } from '@/types';

/** Finished and in-progress solo attempts, filtered to quizzes or practice. */
export function SoloResultsTab({ mode }: { mode: 'quiz' | 'practice' }) {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['solo-history', 'my-results'],
    queryFn: async () => (await api.get('/solo/history', { params: { limit: 100 } })).data.data as SoloHistoryItem[],
  });

  if (isLoading) return <Skeleton variant="rectangular" height={200} aria-label="Loading results" />;

  if (isError) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
        <p className="text-sm text-ink-body">We could not load your results.</p>
        <Button variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  const items = (data ?? []).filter((a) => a.mode === mode);
  if (items.length === 0) {
    return mode === 'quiz' ? (
      <EmptyState
        icon={Play}
        title="No quiz attempts yet"
        description="Play a quiz from your teachers or the library and your results show up here."
        actionLabel="Browse quizzes"
        onAction={() => navigate('/quizzes')}
      />
    ) : (
      <EmptyState
        icon={BookOpen}
        title="No practice rounds yet"
        description="Start a practice round to build your streak and see your progress."
        actionLabel="Start practice"
        onAction={() => navigate('/practice')}
      />
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((a) => {
        const done = a.status === 'finished';
        return (
          <li key={a._id}>
            <Link
              to={done ? `/solo/${a._id}/result` : `/solo/${a._id}`}
              className="glass flex items-center justify-between gap-3 rounded-card p-4 outline-none transition-shadow hover:shadow-popover focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="min-w-0">
                <p className="line-clamp-2 font-semibold text-ink">{a.title}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {new Date(a.finishedAt ?? a.createdAt).toLocaleDateString('en-IN')}
                  {a.category ? ` · ${a.category}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {done ? (
                  <>
                    <span className="text-lg font-bold text-ink">
                      {a.totalScore}
                      <span className="text-xs font-medium text-ink-muted">/{a.maxScore}</span>
                    </span>
                    <Badge variant={a.passed ? 'success' : 'default'} size="sm">
                      {percent(a.accuracy)}
                    </Badge>
                  </>
                ) : (
                  <Badge variant="warning" size="sm">
                    Resume · {a.progress.answered}/{a.progress.total}
                  </Badge>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
