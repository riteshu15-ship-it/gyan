import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Trophy,
  Download,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Avatar } from '@/components/ui/Avatar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Pagination } from '@/components/ui/Pagination';
import api from '@/config/api';
import type { LeaderboardRow } from '@/types';

interface CompetitionOption {
  _id: string;
  name: string;
  category: string;
  status: string;
}

export function LeaderboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'superAdmin';

  const [competitions, setCompetitions] = useState<CompetitionOption[]>([]);
  const [selectedCompId, setSelectedCompId] = useState<string>(
    searchParams.get('competitionId') || ''
  );

  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [compInfo, setCompInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // 1. Fetch available competitions
  useEffect(() => {
    const fetchCompetitions = async () => {
      try {
        const { data } = await api.get('/competitions', {
          params: { limit: 100 },
        });
        const list = data.data || [];
        setCompetitions(list);

        if (!selectedCompId && list.length > 0) {
          setSelectedCompId(list[0]._id);
        }
      } catch (err: unknown) {
        toast.error('Failed to load tournaments list');
      }
    };

    fetchCompetitions();
  }, []);

  // 2. Fetch Leaderboard for selected tournament
  useEffect(() => {
    if (!selectedCompId) return;

    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/results/leaderboard/${selectedCompId}`, {
          params: { page, limit: 25 },
        });

        setLeaderboard(data.data || []);
        setCompInfo(data.competition || null);
        setTotalPages(data.meta?.totalPages || 1);
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to load leaderboard');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [selectedCompId, page]);

  // Handle CSV Export
  const handleExportCSV = async () => {
    if (!selectedCompId) return;
    try {
      setExporting(true);
      const response = await api.get(`/results/export/${selectedCompId}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `leaderboard-${selectedCompId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Leaderboard CSV exported successfully!');
    } catch (err: any) {
      toast.error('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in-50 duration-200 pb-16">
      {/* Header and Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-line ">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-ink flex items-center gap-2">
              <Trophy className="w-7 h-7 text-accent-text" />
              <span>Official Leaderboard</span>
            </h1>
            {compInfo?.isProvisional && (
              <Badge variant="warning" size="sm">
                Provisional
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            Real-time tournament rankings evaluated server-side with verified tie-breaker rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-56 sm:w-64">
            <Select
              value={selectedCompId}
              onChange={(e) => {
                setSelectedCompId(e.target.value);
                setSearchParams({ competitionId: e.target.value });
                setPage(1);
              }}
            >
              {competitions.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </Select>
          </div>

          {isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              loading={exporting}
              onClick={handleExportCSV}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
          )}
        </div>
      </div>

      {/* ── TOP 3 PODIUM VISUALIZATION ─────────────────────────────────── */}
      {!loading && topThree.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          {/* #2 Place (Silver) */}
          {topThree[1] && (
            <Card className="p-5 rounded-hero border-line-strong text-center space-y-3 relative overflow-hidden order-2 sm:order-1 sm:mt-6 shadow-sm bg-surface-muted">
              <div className="w-10 h-10 rounded-card bg-line-strong text-ink font-bold text-lg mx-auto flex items-center justify-center shadow">
                2
              </div>
              <div>
                <h3 className="font-bold text-base text-ink truncate">
                  {topThree[1].teamId.name}
                </h3>
                <p className="text-xs text-ink-muted ">{topThree[1].teamId.category}</p>
              </div>
              <div className="pt-2 border-t border-line flex justify-around text-xs">
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Score</p>
                  <p className="font-bold text-ink text-base">
                    {topThree[1].totalScore}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Accuracy</p>
                  <p className="font-bold text-success text-base">
                    {Math.round(topThree[1].accuracy * 100)}%
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* #1 Place (Gold Winner) */}
          {topThree[0] && (
            <Card className="p-6 rounded-hero border-accent/40 text-center space-y-3 relative overflow-hidden order-1 sm:order-2 shadow-lg ring-2 ring-accent/30 bg-accent-soft">
              <div className="absolute top-2 right-2">
                <Sparkles className="w-5 h-5 text-accent-text animate-pulse" />
              </div>
              <div className="w-12 h-12 rounded-card text-accent-on font-bold text-xl mx-auto flex items-center justify-center shadow-md bg-accent">
                1
              </div>
              <div>
                <h3 className="font-bold text-lg text-ink truncate">
                  {topThree[0].teamId.name}
                </h3>
                <p className="text-xs text-accent-text font-semibold">Tournament Champion</p>
              </div>
              <div className="pt-2 border-t border-accent/30 flex justify-around text-xs">
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Squad Score</p>
                  <p className="font-bold text-primary text-lg">
                    {topThree[0].totalScore}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Accuracy</p>
                  <p className="font-bold text-success text-lg">
                    {Math.round(topThree[0].accuracy * 100)}%
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* #3 Place (Bronze) */}
          {topThree[2] && (
            <Card className="p-5 rounded-hero border-accent/30 text-center space-y-3 relative overflow-hidden order-3 sm:order-3 sm:mt-8 shadow-sm bg-accent-soft">
              <div className="w-10 h-10 rounded-card bg-accent text-accent-on font-bold text-lg mx-auto flex items-center justify-center shadow">
                3
              </div>
              <div>
                <h3 className="font-bold text-base text-ink truncate">
                  {topThree[2].teamId.name}
                </h3>
                <p className="text-xs text-ink-muted ">{topThree[2].teamId.category}</p>
              </div>
              <div className="pt-2 border-t border-line flex justify-around text-xs">
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Score</p>
                  <p className="font-bold text-ink text-base">
                    {topThree[2].totalScore}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted uppercase font-semibold">Accuracy</p>
                  <p className="font-bold text-success text-base">
                    {Math.round(topThree[2].accuracy * 100)}%
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── FULL LEADERBOARD TABLE ───────────────────────────────────── */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Rank</TableHead>
            <TableHead>Squad</TableHead>
            <TableHead>Members</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Accuracy</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-ink-muted ">
                Loading official leaderboard...
              </TableCell>
            </TableRow>
          ) : leaderboard.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-ink-muted ">
                No match results recorded yet for this competition.
              </TableCell>
            </TableRow>
          ) : (
            leaderboard.map((row) => (
              <TableRow key={row._id}>
                <TableCell>
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-card font-bold text-xs ${
                      row.rank === 1
                        ? 'bg-accent text-accent-on'
                        : row.rank === 2
                        ? 'bg-line-strong text-ink'
                        : row.rank === 3
                        ? 'bg-accent text-accent-on'
                        : 'bg-surface-muted text-ink-body '
                    }`}
                  >
                    #{row.rank}
                  </span>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-bold text-sm text-ink ">
                      {row.teamId.name}
                    </p>
                    <p className="text-xs text-ink-muted ">{row.teamId.category}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center -space-x-1.5">
                    {row.members.map((m) => (
                      <Avatar
                        key={m.userId}
                        src={m.avatar}
                        name={m.name}
                        size="sm"
                        className="w-6 h-6 rounded-full border-2 border-surface "
                        title={m.name}
                      />
                    ))}
                  </div>
                </TableCell>
                <TableCell className="font-bold text-sm text-primary">
                  {row.totalScore}
                </TableCell>
                <TableCell>
                  <Badge variant={row.accuracy >= 0.75 ? 'success' : 'info'} size="sm">
                    {Math.round(row.accuracy * 100)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-xs font-mono text-ink-muted">
                  {row.totalDurationSeconds}s
                </TableCell>
                <TableCell>
                  {row.isProvisional ? (
                    <Badge variant="warning" size="sm">
                      Provisional
                    </Badge>
                  ) : (
                    <Badge variant="success" size="sm">
                      Final
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
