import { useState, useEffect } from 'react';
import { useSearchParams, useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Trophy,
  ArrowLeft,
  CheckCircle,
  HelpCircle,
  Users,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import api from '@/config/api';
import type { TournamentResult, PlayerResultSummary } from '@/types';

interface DetailedQuestionReview {
  questionIndex: number;
  text: string;
  type: string;
  options: Array<{ id: string; text: string }>;
  points: number;
  correctAnswers?: string[];
  explanation?: string;
  answers: Array<{
    userId: string;
    selectedOptions: string[];
    isCorrect: boolean;
    scoreAwarded: number;
    speedBonusAwarded: number;
    timeTakenSeconds: number;
  }>;
}

export function ResultScorecardPage() {
  const [searchParams] = useSearchParams();
  const { id: routeId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const targetId = routeId || searchParams.get('session');

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<TournamentResult | null>(null);
  const [players, setPlayers] = useState<PlayerResultSummary[]>([]);
  const [questions, setQuestions] = useState<DetailedQuestionReview[]>([]);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);

  useEffect(() => {
    if (!targetId) {
      toast.error('No tournament session or result specified');
      navigate('/dashboard');
      return;
    }

    const fetchResult = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/results/${targetId}`);
        setResult(data.data.result);
        setPlayers(data.data.playerResults || []);
        setQuestions(data.data.questionsReview || []);
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to load tournament scorecard');
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [targetId, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-ink-muted">Calculating verified scorecard...</p>
      </div>
    );
  }

  if (!result) return null;

  const rank = result.rank;
  const podiumStyles =
    rank === 1
      ? 'bg-accent text-accent-on border-accent'
      : rank === 2
      ? 'bg-surface-muted text-ink border-line-strong'
      : rank === 3
      ? 'bg-accent-soft text-ink border-accent/40'
      : 'bg-primary text-primary-on border-primary';

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in-50 duration-200 pb-16">
      {/* Back Link */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(`/leaderboard?competitionId=${result.competitionId._id}`)}
          leftIcon={<Trophy className="w-4 h-4 text-accent-text" />}
        >
          View Tournament Leaderboard
        </Button>
      </div>

      {/* ── HEADER SCORECARD BANNER ─────────────────────────────────── */}
      <div className="glass rounded-hero p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning">{result.competitionId.category}</Badge>
              {result.isProvisional ? (
                <Badge variant="info">Provisional Rank</Badge>
              ) : (
                <Badge variant="success">Final Certified Rank</Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold font-display text-ink ">
              {result.competitionId.name}
            </h1>

            <p className="text-xs sm:text-sm text-ink-muted">
              Squad: <strong className="text-ink ">{result.teamId.name}</strong> • Completed in{' '}
              {result.totalDurationSeconds}s
            </p>
          </div>

          {/* Rank Badge / Trophy */}
          <div
            className={`flex flex-col items-center justify-center p-5 rounded-hero border shadow-lg min-w-[140px] text-center ${podiumStyles}`}
          >
            <Trophy className="w-8 h-8 mb-1 drop-shadow" />
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">
              Tournament Rank
            </span>
            <span className="text-3xl sm:text-4xl font-bold font-display mt-0.5">
              #{rank}
            </span>
            {result.isProvisional && (
              <span className="text-xs font-semibold opacity-75 mt-0.5">
                (Subject to final matches)
              </span>
            )}
          </div>
        </div>

        {/* 4 Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-8 pt-6 border-t border-line ">
          <div className="p-3.5 rounded-card bg-surface-muted text-center">
            <p className="text-xs font-bold uppercase text-ink-muted ">Total Squad Score</p>
            <p className="text-2xl font-bold font-display text-primary mt-1">
              {result.totalScore}
            </p>
          </div>

          <div className="p-3.5 rounded-card bg-surface-muted text-center">
            <p className="text-xs font-bold uppercase text-ink-muted ">Squad Accuracy</p>
            <p className="text-2xl font-bold font-display text-success mt-1">
              {Math.round(result.accuracy * 100)}%
            </p>
          </div>

          <div className="p-3.5 rounded-card bg-surface-muted text-center">
            <p className="text-xs font-bold uppercase text-ink-muted ">Correct Answers</p>
            <p className="text-2xl font-bold font-display text-primary mt-1">
              {result.correctCount}
            </p>
          </div>

          <div className="p-3.5 rounded-card bg-surface-muted text-center">
            <p className="text-xs font-bold uppercase text-ink-muted ">Total Duration</p>
            <p className="text-2xl font-bold font-display text-ink-body mt-1">
              {result.totalDurationSeconds}s
            </p>
          </div>
        </div>
      </div>

      {/* ── SQUAD PLAYER BREAKDOWN ───────────────────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold font-display text-ink flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <span>Squad Member Performance</span>
        </h2>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Player</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Correct</TableHead>
              <TableHead>Accuracy</TableHead>
              <TableHead>Avg Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {players.map((p) => (
              <TableRow key={p.userId}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar src={p.avatar} name={p.name} size="sm" className="w-8 h-8 rounded-input" />
                    <div>
                      <p className="font-semibold text-xs text-ink ">
                        {p.name}
                      </p>
                      <p className="text-xs text-ink-muted ">Player ID: {p.userId.slice(-6)}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-bold text-sm text-primary">
                  {p.playerScore} pts
                </TableCell>
                <TableCell className="text-xs">
                  {p.correctCount} / {p.correctCount + p.incorrectCount + p.unansweredCount}
                </TableCell>
                <TableCell>
                  <Badge variant={p.accuracy >= 0.75 ? 'success' : 'info'} size="sm">
                    {Math.round(p.accuracy * 100)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-xs font-mono text-ink-muted">
                  {p.avgResponseTime}s
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── QUESTION-BY-QUESTION REVIEW ──────────────────────────────── */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-ink flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              <span>Question Review & Explanations</span>
            </h2>
            <span className="text-xs text-ink-muted font-medium">
              {questions.length} Questions Evaluated
            </span>
          </div>

          <div className="space-y-3">
            {questions.map((q) => {
              const isOpen = expandedQuestion === q.questionIndex;

              return (
                <div
                  key={q.questionIndex}
                  className="glass rounded-card overflow-hidden transition-all shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedQuestion(isOpen ? null : q.questionIndex)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-surface-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-card bg-primary-soft flex items-center justify-center text-xs font-bold text-primary ">
                        Q{q.questionIndex}
                      </div>
                      <p className="text-sm font-semibold text-ink truncate max-w-md sm:max-w-xl">
                        {q.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="default" size="sm">
                        {q.points} pts
                      </Badge>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-ink-muted " />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-ink-muted " />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="p-5 border-t border-line space-y-4 bg-surface-muted text-xs">
                      {/* Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const isCorrect = q.correctAnswers?.includes(opt.id);

                          return (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-card border flex items-center gap-2.5 ${
                                isCorrect
                                  ? 'bg-success-soft border-success/40 text-success font-semibold'
                                  : 'glass border-line text-ink-muted '
                              }`}
                            >
                              <span
                                className={`w-6 h-6 rounded-input flex items-center justify-center text-xs font-bold ${
                                  isCorrect
                                    ? 'bg-success text-surface'
                                    : 'bg-surface-muted text-ink-muted '
                                }`}
                              >
                                {opt.id}
                              </span>
                              <span>{opt.text}</span>
                              {isCorrect && (
                                <CheckCircle className="w-4 h-4 text-success ml-auto" />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation */}
                      {q.explanation && (
                        <div className="p-3.5 bg-info-soft rounded-card border border-info/30 text-ink-body ">
                          <p className="font-bold text-primary mb-1 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Official Explanation
                          </p>
                          <p className="leading-relaxed">{q.explanation}</p>
                        </div>
                      )}

                      {/* Squad Submissions */}
                      <div className="pt-2">
                        <p className="font-bold text-ink-body mb-2">
                          Squad Submissions
                        </p>
                        <div className="space-y-1.5">
                          {q.answers.map((ans) => {
                            const playerObj = players.find((p) => p.userId === ans.userId);
                            return (
                              <div
                                key={ans.userId}
                                className="flex items-center justify-between p-2 rounded-input glass"
                              >
                                <span className="font-medium text-ink ">
                                  {playerObj?.name || 'Player'}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-ink-muted ">
                                    Picked: [{ans.selectedOptions.join(', ')}]
                                  </span>
                                  {ans.isCorrect ? (
                                    <Badge variant="success" size="sm">
                                      +{ans.scoreAwarded} pts ({ans.timeTakenSeconds}s)
                                    </Badge>
                                  ) : (
                                    <Badge variant="error" size="sm">
                                      0 pts ({ans.timeTakenSeconds}s)
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
