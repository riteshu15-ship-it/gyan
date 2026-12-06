import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import api from '@/config/api';
import type { UserMatchHistoryItem } from '@/types';

interface HistoryPage {
  items: UserMatchHistoryItem[];
  totalPages: number;
}

const PAGE_SIZE = 15;

const playedOn = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

const rankLabel = (rank: number | string) => (typeof rank === 'number' ? `#${rank}` : rank);

/** Competition results: a table on desktop, a card list on phones. */
export function CompetitionResultsTab() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-results', 'competitions', page],
    queryFn: async (): Promise<HistoryPage> => {
      const res = await api.get('/results/history', { params: { page, limit: PAGE_SIZE } });
      return { items: (res.data?.data ?? []) as UserMatchHistoryItem[], totalPages: res.data?.meta?.totalPages ?? 1 };
    },
  });

  if (isLoading) return <Skeleton variant="rectangular" height={240} aria-label="Loading competition results" />;

  if (isError) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
        <p className="text-sm text-ink-body">We could not load your competition results.</p>
        <Button variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  const items = data?.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title="No competitions yet"
        description="Join a live competition and your scorecards will show up here."
        actionLabel="Browse competitions"
        onAction={() => navigate('/competitions')}
      />
    );
  }

  const scorecard = (item: UserMatchHistoryItem) => `/results?session=${item.gameSessionId}`;

  return (
    <div className="space-y-4">
      {/* Phones: one card per result */}
      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li key={item._id}>
            <Link
              to={scorecard(item)}
              className="glass flex items-center justify-between gap-3 rounded-card p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="min-w-0">
                <p className="line-clamp-2 font-semibold text-ink">{item.competition.name}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {playedOn(item.playedAt)} · {item.team.name}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge variant="info" size="sm">{item.competition.category}</Badge>
                  <Badge variant={item.accuracy >= 0.75 ? 'success' : 'default'} size="sm">
                    {Math.round(item.accuracy * 100)}% accuracy
                  </Badge>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-lg font-bold text-ink">{rankLabel(item.rank)}</p>
                {item.isProvisional && <p className="text-xs text-accent-text">Provisional</p>}
                <p className="text-sm font-semibold text-primary">{item.playerScore} pts</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Tablet and desktop: table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Competition</TableHead>
              <TableHead>Team</TableHead>
              <TableHead>Rank</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Accuracy</TableHead>
              <TableHead>Played (IST)</TableHead>
              <TableHead>
                <span className="sr-only">Scorecard</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item._id}>
                <TableCell>
                  <p className="line-clamp-2 max-w-xs text-sm font-semibold text-ink">{item.competition.name}</p>
                  <Badge variant="info" size="sm" className="mt-1">{item.competition.category}</Badge>
                </TableCell>
                <TableCell className="text-sm">{item.team.name}</TableCell>
                <TableCell>
                  <span className="font-semibold text-ink">{rankLabel(item.rank)}</span>
                  {item.isProvisional && <span className="block text-xs text-accent-text">Provisional</span>}
                </TableCell>
                <TableCell className="font-semibold text-primary">{item.playerScore} pts</TableCell>
                <TableCell>
                  <Badge variant={item.accuracy >= 0.75 ? 'success' : 'info'} size="sm">
                    {Math.round(item.accuracy * 100)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-ink-muted">{playedOn(item.playedAt)}</TableCell>
                <TableCell>
                  <Link to={scorecard(item)}>
                    <Button size="sm" variant="ghost" rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden />}>
                      Scorecard
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Pagination currentPage={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
    </div>
  );
}
