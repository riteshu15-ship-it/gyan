import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, CheckCircle2, Flag, Lightbulb, XCircle } from 'lucide-react';
import api from '@/config/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { CircularTimer } from '@/components/game/CircularTimer';
import { cn } from '@/lib/utils';
import { apiError } from '@/lib/quiz';
import type { SoloAnswerResponse, SoloState } from '@/types';

type Phase = 'answering' | 'submitting' | 'feedback';

export function SoloPlayPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const [state, setState] = useState<SoloState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>('answering');
  const [feedback, setFeedback] = useState<SoloAnswerResponse | null>(null);
  const [remaining, setRemaining] = useState(0);

  // Server clock offset so a wrong device clock can't change the countdown
  const offsetRef = useRef(0);
  const deadlineRef = useRef(0);
  const timeUpFiredRef = useRef(false);
  const selectedRef = useRef<string[]>([]);
  selectedRef.current = selected;
  const typedRef = useRef('');
  typedRef.current = typed;

  const goToResult = useCallback(() => navigate(`/solo/${attemptId}/result`, { replace: true }), [navigate, attemptId]);

  const loadState = useCallback(async () => {
    try {
      const { data } = await api.get(`/solo/attempts/${attemptId}`);
      const next = data.data as SoloState;
      if (next.status === 'finished' || !next.current) {
        goToResult();
        return;
      }
      offsetRef.current = new Date(next.serverNow).getTime() - Date.now();
      deadlineRef.current = new Date(next.current.deadline).getTime();
      timeUpFiredRef.current = false;
      setState(next);
      setSelected([]);
      setTyped('');
      setFeedback(null);
      setPhase('answering');
      setLoadError(null);
    } catch (err) {
      setLoadError(apiError(err, 'Could not load this quiz.'));
    }
  }, [attemptId, goToResult]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const questionId = state?.current?.question._id;

  const submit = useCallback(
    async (picked: string[], typedAnswer?: string) => {
      if (!questionId) return;
      setPhase('submitting');
      try {
        const { data } = await api.post(`/solo/attempts/${attemptId}/answer`, {
          questionId,
          selectedOptions: picked,
          ...(typedAnswer !== undefined ? { typedAnswer } : {}),
        });
        const res = data.data as SoloAnswerResponse;
        if (res.feedback) {
          setFeedback(res);
          setPhase('feedback');
        } else if (res.finished) {
          goToResult();
        } else {
          await loadState();
        }
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 409 || status === 400) {
          // Time ran out on the server or the question moved on - just resync
          toast.info('Time was up for that question.');
          await loadState();
        } else {
          toast.error(apiError(err, 'Could not save your answer. Check your connection.'));
          setPhase('answering');
        }
      }
    },
    [attemptId, questionId, goToResult, loadState]
  );

  // Countdown. When it reaches zero we submit whatever is selected (possibly nothing).
  useEffect(() => {
    if (!state?.current || phase !== 'answering') return;
    const tick = () => {
      const msLeft = deadlineRef.current - (Date.now() + offsetRef.current);
      const secs = Math.max(0, Math.ceil(msLeft / 1000));
      setRemaining(secs);
      if (msLeft <= 0 && !timeUpFiredRef.current) {
        timeUpFiredRef.current = true;
        submit(selectedRef.current, typedRef.current);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [state, phase, submit]);

  const toggle = (optionId: string) => {
    if (phase !== 'answering' || !state?.current) return;
    const multi = state.current.question.type === 'multiple_correct';
    setSelected((prev) =>
      multi ? (prev.includes(optionId) ? prev.filter((x) => x !== optionId) : [...prev, optionId]) : [optionId]
    );
  };

  const finishEarly = async () => {
    if (!window.confirm('Finish now? Questions you have not answered will count as skipped.')) return;
    try {
      await api.post(`/solo/attempts/${attemptId}/finish`);
      goToResult();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <EmptyState icon={Flag} title="We could not open this quiz" description={loadError} />
        <Link to="/quizzes" className="inline-flex text-sm font-semibold text-primary ">
          ← Back to quizzes
        </Link>
      </div>
    );
  }

  if (!state?.current) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton variant="rectangular" height={80} />
        <Skeleton variant="rectangular" height={300} />
      </div>
    );
  }

  const { question, index } = state.current;
  const isMulti = question.type === 'multiple_correct';
  const isTyped = question.type === 'text_answer' || question.type === 'fill_blank';
  const hasAnswer = isTyped ? typed.trim() !== '' : selected.length > 0;
  const inFeedback = phase === 'feedback' && feedback?.feedback;
  const progress = Math.round((state.answered / state.total) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-wide text-ink-muted ">{state.title}</p>
            <p className="font-display text-lg font-bold text-ink ">
              Question {index + 1} <span className="text-ink-muted">of {state.total}</span>
            </p>
          </div>
          <CircularTimer totalSeconds={question.timeLimit} remainingSeconds={remaining} size={64} strokeWidth={6} />
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label="Quiz progress"
          className="h-2 overflow-hidden rounded-full bg-surface-muted "
        >
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card className="space-y-5 p-5 sm:p-7">
        <div>
          <h1 className="font-display text-xl font-bold leading-snug text-ink sm:text-2xl">{question.text}</h1>
          {isMulti && <p className="mt-1 text-sm text-ink-muted ">Select all that apply.</p>}
        </div>
        {question.image && (
          <img src={question.image} alt="" className="max-h-64 w-full rounded-card object-contain" />
        )}

        {isTyped && (
          <div className="space-y-2">
            <label htmlFor="typed-answer" className="text-sm font-semibold text-ink">
              {question.type === 'fill_blank' ? 'Fill in the blank' : 'Your answer'}
            </label>
            <input
              id="typed-answer"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={200}
              value={typed}
              disabled={phase !== 'answering'}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && phase === 'answering' && hasAnswer) {
                  timeUpFiredRef.current = true;
                  submit([], typed);
                }
              }}
              className="field h-14 text-lg"
              autoFocus
            />
            <p className="text-xs text-ink-muted">Capital letters, spaces and punctuation do not matter.</p>
          </div>
        )}

        <div className="space-y-3" role={isMulti ? 'group' : 'radiogroup'} aria-label="Answer options" hidden={isTyped}>
          {question.options.map((opt, i) => {
            const isSelected = selected.includes(opt.id);
            const correct = inFeedback ? feedback!.feedback!.correctAnswers.includes(opt.id) : false;
            const wrongPick = inFeedback && isSelected && !correct;
            return (
              <button
                key={opt.id}
                type="button"
                role={isMulti ? 'checkbox' : 'radio'}
                aria-checked={isSelected}
                disabled={phase !== 'answering'}
                onClick={() => toggle(opt.id)}
                className={cn(
                  'flex min-h-[56px] w-full items-center gap-3 rounded-card border-2 px-4 py-3 text-left text-base font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  !inFeedback && !isSelected && 'border-line bg-surface text-ink hover:border-primary/40 ',
                  !inFeedback && isSelected && 'border-primary/40 bg-primary-soft text-ink ',
                  inFeedback && correct && 'border-success/40 bg-success-soft text-ink ',
                  wrongPick && 'border-danger/40 bg-danger-soft text-ink ',
                  inFeedback && !correct && !wrongPick && 'border-line opacity-60 '
                )}
              >
                <span
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold',
                    isSelected ? 'bg-primary text-primary-on' : 'bg-surface-muted text-ink-body ',
                    inFeedback && correct && 'bg-success text-surface',
                    wrongPick && 'bg-danger text-danger-on'
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{opt.text}</span>
                {inFeedback && correct && <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-label="Correct answer" />}
                {wrongPick && <XCircle className="h-5 w-5 shrink-0 text-danger-text" aria-label="Your answer was wrong" />}
              </button>
            );
          })}
        </div>

        {inFeedback ? (
          <div className="space-y-4" aria-live="polite">
            <div
              className={cn(
                'rounded-card px-4 py-3 text-sm font-semibold',
                feedback!.feedback!.isCorrect
                  ? 'bg-success-soft text-success '
                  : 'bg-danger-soft text-danger-text '
              )}
            >
              {feedback!.feedback!.isCorrect
                ? `Correct! +${feedback!.feedback!.scoreAwarded} points`
                : feedback!.feedback!.scoreAwarded < 0
                ? `Not quite. ${feedback!.feedback!.scoreAwarded} points`
                : !hasAnswer
                ? 'Time ran out on this one.'
                : isTyped
                ? `Not quite. Accepted answer: ${feedback!.feedback!.correctAnswers.join(' / ')}`
                : 'Not quite — see the right answer above.'}
            </div>
            {feedback!.feedback!.explanation && (
              <p className="flex gap-2 text-sm text-ink-body ">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden />
                {feedback!.feedback!.explanation}
              </p>
            )}
            <Button
              size="lg"
              fullWidth
              rightIcon={<ArrowRight className="h-5 w-5" />}
              onClick={() => (feedback!.finished ? goToResult() : loadState())}
              autoFocus
            >
              {feedback!.finished ? 'See my results' : 'Next question'}
            </Button>
          </div>
        ) : (
          <Button
            size="lg"
            fullWidth
            loading={phase === 'submitting'}
            disabled={!hasAnswer}
            onClick={() => {
              timeUpFiredRef.current = true;
              if (isTyped) submit([], typed);
              else submit(selected);
            }}
          >
            Lock in answer
          </Button>
        )}
      </Card>

      <div className="text-center">
        <button type="button" onClick={finishEarly} className="text-sm font-semibold text-ink-muted underline-offset-4 hover:underline ">
          Finish early
        </button>
      </div>
    </div>
  );
}
