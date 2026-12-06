import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { isCancel } from 'axios';
import { toast } from 'sonner';
import { CheckCircle2, Eye, ImageIcon, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/hooks/useAuth';
import { EDUCATION_LEVELS } from '@/lib/quiz';
import { cn } from '@/lib/utils';
import { ImportQuestionsModal } from '@/components/questions/ImportQuestionsModal';
import api from '@/config/api';

/* ═════════════════════════════ Types & constants ═════════════════════════════ */

type QuestionType = 'single_choice' | 'multiple_correct' | 'true_false' | 'image_question' | 'text_answer' | 'fill_blank';
type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

interface QuestionItem {
  _id: string;
  text: string;
  type: QuestionType;
  difficulty: Difficulty;
  educationLevel: string;
  points: number;
  timeLimit: number;
  status: 'draft' | 'published';
  correctAnswers?: string[];
  explanation?: string;
  image?: string;
  createdBy?: string;
  options: Array<{ id: string; text: string }>;
  subjectId?: { name: string; code: string } | string;
}

interface SubjectOption {
  _id: string;
  name: string;
  code: string;
}

interface ListMeta {
  page: number;
  totalPages: number;
  total: number;
}

interface QuestionFormValues {
  text: string;
  type: QuestionType;
  difficulty: Difficulty;
  educationLevel: string;
  subjectId: string;
  status: 'published' | 'draft';
  points: number;
  timeLimit: number;
  explanation: string;
  image: string;
  options: Array<{ text: string }>;
  /** Indices (into `options`) of the correct answers */
  correct: number[];
  /** Typed-answer questions: accepted answers, one per line */
  accepted: string;
}

const PAGE_SIZE = 20;
const MAX_OPTIONS = 6;
const MIN_OPTIONS = 2;
const FORM_ID = 'question-form';

const TYPE_LABEL: Record<QuestionType, string> = {
  single_choice: 'Single choice',
  multiple_correct: 'Multiple correct',
  true_false: 'True / False',
  image_question: 'Image question',
  text_answer: 'Typed answer',
  fill_blank: 'Fill in the blank',
};

const isTypedType = (t: QuestionType) => t === 'text_answer' || t === 'fill_blank';
const MAX_ACCEPTED = 20;

const DIFFICULTY_BADGE: Record<Difficulty, 'success' | 'info' | 'warning' | 'error'> = {
  easy: 'success',
  medium: 'info',
  hard: 'warning',
  expert: 'error',
};

const letter = (i: number) => String.fromCharCode(65 + i);
const blankOptions = (n = 4) => Array.from({ length: n }, () => ({ text: '' }));
const isSingleAnswer = (t: QuestionType) => t !== 'multiple_correct';

const DEFAULT_VALUES: QuestionFormValues = {
  text: '',
  type: 'single_choice',
  difficulty: 'medium',
  educationLevel: 'Class 10',
  subjectId: '',
  status: 'published',
  points: 100,
  timeLimit: 30,
  explanation: '',
  image: '',
  options: blankOptions(),
  correct: [0],
  accepted: '',
};

function errorMessage(err: unknown, fallback: string): string {
  return (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || fallback;
}

function subjectName(q: QuestionItem): string {
  return typeof q.subjectId === 'object' && q.subjectId ? q.subjectId.name : '';
}

/* ═════════════════════════════ Page ═════════════════════════════ */

export function AdminQuestionsPage() {
  const { user } = useAuth();
  const isModerator = user?.role === 'admin' || user?.role === 'superAdmin';

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [meta, setMeta] = useState<ListMeta>({ page: 1, totalPages: 1, total: 0 });
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filters
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [onlyMine, setOnlyMine] = useState(false);

  // Dialogs
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [viewing, setViewing] = useState<QuestionItem | null>(null);
  const [deleting, setDeleting] = useState<QuestionItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  /* ── Data ── */

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterLevel, filterDifficulty, filterType, onlyMine]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    api
      .get('/questions', {
        signal: controller.signal,
        params: {
          search: debouncedSearch || undefined,
          educationLevel: filterLevel !== 'all' ? filterLevel : undefined,
          difficulty: filterDifficulty !== 'all' ? filterDifficulty : undefined,
          type: filterType !== 'all' ? filterType : undefined,
          mine: onlyMine ? 'true' : undefined,
          page,
          limit: PAGE_SIZE,
        },
      })
      .then(({ data }) => {
        setQuestions((data.data as QuestionItem[]) ?? []);
        setMeta({
          page: data.meta?.page ?? page,
          totalPages: data.meta?.totalPages ?? 1,
          total: data.meta?.total ?? (data.data?.length ?? 0),
        });
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (isCancel(err)) return; // superseded by a newer request
        toast.error('Failed to load questions');
        setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, filterLevel, filterDifficulty, filterType, onlyMine, page, refreshKey]);

  useEffect(() => {
    api
      .get('/categories/subjects')
      .then(({ data }) => setSubjects((data.data as SubjectOption[]) ?? []))
      .catch(() => toast.error('Could not load subjects'));
  }, []);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const canDelete = useCallback((q: QuestionItem) => isModerator || q.createdBy === user?._id, [isModerator, user?._id]);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      setDeleteBusy(true);
      await api.delete(`/questions/${deleting._id}`);
      toast.success('Question removed.');
      setDeleting(null);
      refresh();
    } catch (err) {
      toast.error(errorMessage(err, 'Cannot delete question.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const hasFilters = Boolean(debouncedSearch) || filterLevel !== 'all' || filterDifficulty !== 'all' || filterType !== 'all' || onlyMine;
  const clearFilters = () => {
    setSearch('');
    setFilterLevel('all');
    setFilterDifficulty('all');
    setFilterType('all');
    setOnlyMine(false);
  };

  /* ── Render ── */

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between ">
        <div>
          <p className="eyebrow">Content</p>
          <h1 className="page-title mt-1">Question Bank</h1>
          <p className="page-subtitle">
            Curate questions across difficulty tiers and education levels. You see your own questions plus the shared bank.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setIsImportOpen(true)} leftIcon={<Upload className="h-4 w-4" aria-hidden />}>
            Import CSV
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add question
          </Button>
        </div>
      </header>

      {/* Filters */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              aria-label="Search questions"
              placeholder="Search question text…"
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type="search"
            />
          </div>
          <Select aria-label="Education level" value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
            <option value="all">All levels</option>
            {EDUCATION_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
          <Select aria-label="Difficulty" value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)}>
            <option value="all">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="expert">Expert</option>
          </Select>
          <Select aria-label="Question type" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="all">All types</option>
            {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-body ">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
              className="h-4 w-4 rounded border-line-strong text-primary focus:ring-primary"
            />
            Only my questions
          </label>
          <div className="flex items-center gap-3 text-sm text-ink-muted ">
            <span aria-live="polite">{loading ? 'Loading…' : `${meta.total} question${meta.total === 1 ? '' : 's'}`}</span>
            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters} leftIcon={<X className="h-3.5 w-3.5" />}>
                Clear filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* List */}
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} variant="rectangular" height={64} />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No questions match your filters' : 'Your question bank is empty'}
          description={hasFilters ? 'Try a different search or clear the filters.' : 'Add your first question to start building quizzes.'}
          actionLabel={hasFilters ? 'Clear filters' : 'Add question'}
          onAction={hasFilters ? clearFilters : () => setIsCreateOpen(true)}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Question</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Difficulty</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Answer</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questions.map((q) => (
                  <TableRow key={q._id}>
                    <TableCell className="min-w-[280px] max-w-md">
                      <button
                        type="button"
                        onClick={() => setViewing(q)}
                        title={q.text}
                        className="block w-full break-words text-left font-semibold leading-snug text-ink hover:text-primary "
                      >
                        <span className="line-clamp-2">{q.text}</span>
                      </button>
                      <p className="mt-1 text-xs text-ink-muted ">
                        {[subjectName(q), `${q.points} pts`, `${q.timeLimit}s`].filter(Boolean).join(' · ')}
                        {q.status === 'draft' && ' · Draft'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="info" size="sm">
                        {q.educationLevel}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={DIFFICULTY_BADGE[q.difficulty] ?? 'default'} size="sm" className="capitalize">
                        {q.difficulty}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-ink-muted ">{TYPE_LABEL[q.type] ?? q.type}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-bold text-success ">
                      {q.correctAnswers?.join(', ') || <span className="font-medium text-ink-muted">Hidden</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setViewing(q)} aria-label="View full question" className="px-2">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canDelete(q) ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleting(q)}
                            aria-label="Delete question"
                            className="px-2 text-danger-text hover:bg-danger-soft "
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <span className="px-2 text-xs text-ink-muted">Shared</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {questions.map((q) => (
              <li key={q._id}>
                <Card className="space-y-3 p-4">
                  <button type="button" onClick={() => setViewing(q)} className="block w-full break-words text-left font-semibold leading-snug text-ink ">
                    <span className="line-clamp-3">{q.text}</span>
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="info" size="sm">{q.educationLevel}</Badge>
                    <Badge variant={DIFFICULTY_BADGE[q.difficulty] ?? 'default'} size="sm" className="capitalize">{q.difficulty}</Badge>
                    <Badge size="sm">{TYPE_LABEL[q.type] ?? q.type}</Badge>
                    {q.status === 'draft' && <Badge variant="warning" size="sm">Draft</Badge>}
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-3 ">
                    <span className="text-xs text-ink-muted ">{q.points} pts · {q.timeLimit}s</span>
                    <div className="flex gap-1">
                      <Button size="sm" variant="secondary" onClick={() => setViewing(q)} leftIcon={<Eye className="h-3.5 w-3.5" />}>View</Button>
                      {canDelete(q) && (
                        <Button size="sm" variant="ghost" onClick={() => setDeleting(q)} aria-label="Delete question" className="px-2 text-danger-text ">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination currentPage={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}

      <QuestionFormModal
        open={isCreateOpen}
        subjects={subjects}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => {
          setIsCreateOpen(false);
          setPage(1);
          refresh();
        }}
      />

      <ImportQuestionsModal
        open={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImported={() => {
          setIsImportOpen(false);
          setPage(1);
          refresh();
        }}
      />

      <QuestionDetailModal question={viewing} onClose={() => setViewing(null)} />

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this question?"
        description="This cannot be undone. Quizzes that already use it keep working."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleteBusy} onClick={confirmDelete}>
              Delete
            </Button>
          </div>
        }
      >
        <p className="line-clamp-4 break-words rounded-card bg-surface-muted p-3 text-sm text-ink ">{deleting?.text}</p>
      </Modal>
    </div>
  );
}

/* ═════════════════════════════ Detail (full content) ═════════════════════════════ */

function QuestionDetailModal({ question, onClose }: { question: QuestionItem | null; onClose: () => void }) {
  const q = question;
  return (
    <Modal open={q !== null} onClose={onClose} title="Question details" size="lg" footer={<div className="flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>}>
      {q && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info">{q.educationLevel}</Badge>
            <Badge variant={DIFFICULTY_BADGE[q.difficulty] ?? 'default'} className="capitalize">{q.difficulty}</Badge>
            <Badge>{TYPE_LABEL[q.type] ?? q.type}</Badge>
            {subjectName(q) && <Badge>{subjectName(q)}</Badge>}
            <Badge>{q.points} pts</Badge>
            <Badge>{q.timeLimit}s</Badge>
            {q.status === 'draft' && <Badge variant="warning">Draft</Badge>}
          </div>

          <p className="whitespace-pre-wrap break-words text-lg font-semibold leading-relaxed text-ink " lang="hi">
            {q.text}
          </p>

          {q.image && <img src={q.image} alt="" className="max-h-64 w-full rounded-card border border-line object-contain " />}

          <ul className="space-y-2" aria-label="Options">
            {q.options.map((o) => {
              const known = Array.isArray(q.correctAnswers);
              const correct = known && q.correctAnswers!.includes(o.id);
              return (
                <li
                  key={o.id}
                  className={cn(
                    'flex items-start gap-3 rounded-card border px-3.5 py-3 text-sm',
                    correct
                      ? 'border-success/30 bg-success-soft '
                      : 'border-line bg-surface '
                  )}
                >
                  <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-input text-xs font-bold', correct ? 'bg-success text-surface' : 'bg-surface-muted text-ink-body ')}>
                    {o.id}
                  </span>
                  <span className="min-w-0 flex-1 break-words pt-0.5 text-ink " lang="hi">{o.text}</span>
                  {correct && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-label="Correct answer" />}
                </li>
              );
            })}
          </ul>

          {q.explanation && (
            <div className="rounded-card bg-primary-soft p-4 text-sm text-ink ">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-primary ">Explanation</p>
              <p className="whitespace-pre-wrap break-words" lang="hi">{q.explanation}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ═════════════════════════════ Create form ═════════════════════════════ */

function QuestionFormModal({
  open,
  subjects,
  onClose,
  onCreated,
}: {
  open: boolean;
  subjects: SubjectOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormValues>({ defaultValues: DEFAULT_VALUES, mode: 'onTouched' });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'options' });
  const [answerError, setAnswerError] = useState<string | null>(null);

  const type = watch('type');
  const correct = watch('correct');
  const isTrueFalse = type === 'true_false';
  const isTyped = isTypedType(type);
  const isImage = type === 'image_question';

  // Fresh form every time the dialog opens
  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES);
      setAnswerError(null);
    }
  }, [open, reset]);

  const onTypeChange = (next: QuestionType) => {
    setAnswerError(null);
    if (next === 'true_false') {
      replace([{ text: 'True' }, { text: 'False' }]);
      setValue('correct', [0]);
      return;
    }
    // Leaving True/False → back to four blank options
    if (getValues('options').length === 2 && getValues('options')[0]?.text === 'True') {
      replace(blankOptions());
      setValue('correct', [0]);
      return;
    }
    // Single-answer types keep at most one correct answer
    if (isSingleAnswer(next)) setValue('correct', getValues('correct').slice(0, 1));
  };

  const toggleCorrect = (index: number) => {
    setAnswerError(null);
    const current = getValues('correct');
    if (isSingleAnswer(getValues('type'))) {
      setValue('correct', [index]);
    } else {
      setValue('correct', current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort((a, b) => a - b));
    }
  };

  const removeOption = (index: number) => {
    remove(index);
    // Re-map correct indices after deletion
    setValue(
      'correct',
      getValues('correct')
        .filter((i) => i !== index)
        .map((i) => (i > index ? i - 1 : i))
    );
  };

  const onSubmit = async (v: QuestionFormValues) => {
    const typedQuestion = isTypedType(v.type);
    const acceptedAnswers = Array.from(new Set(v.accepted.split('\n').map((a) => a.trim()).filter(Boolean)));
    const picked = v.correct.filter((i) => i < v.options.length);
    if (typedQuestion) {
      if (acceptedAnswers.length === 0) {
        setAnswerError('Add at least one accepted answer.');
        return;
      }
      if (acceptedAnswers.length > MAX_ACCEPTED) {
        setAnswerError(`Use at most ${MAX_ACCEPTED} accepted answers.`);
        return;
      }
      if (v.type === 'fill_blank' && !v.text.includes('____')) {
        setAnswerError('Write the blank as ____ (four underscores) in the question text.');
        return;
      }
    } else if (picked.length === 0) {
      setAnswerError('Select the correct answer by clicking its letter.');
      return;
    }

    try {
      await api.post('/questions', {
        text: v.text.trim(),
        type: v.type,
        options: typedQuestion ? [] : v.options.map((o, i) => ({ id: letter(i), text: o.text.trim() })),
        correctAnswers: typedQuestion ? acceptedAnswers : picked.map(letter),
        explanation: v.explanation.trim() || undefined,
        image: v.type === 'image_question' ? v.image.trim() : undefined,
        subjectId: v.subjectId,
        difficulty: v.difficulty,
        educationLevel: v.educationLevel,
        status: v.status,
        points: Number(v.points),
        timeLimit: Number(v.timeLimit),
      });
      toast.success('Question added to the bank.');
      onCreated();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to create question.'));
    }
  };

  const textLength = watch('text')?.length ?? 0;
  const optionHint = useMemo(
    () => (isTrueFalse ? 'Choose whether “True” or “False” is the correct answer.' : isSingleAnswer(type) ? 'Click a letter to mark the one correct answer.' : 'Click letters to mark every correct answer.'),
    [isTrueFalse, type]
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Add question"
      description="Write the question, set the answers, then save it to the bank."
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} loading={isSubmitting}>
            Save question
          </Button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* ── Question ── */}
        <section className="space-y-4" aria-labelledby="sec-question">
          <h3 id="sec-question" className="eyebrow">Question</h3>
          <Textarea
            label="Question text"
            required
            rows={3}
            placeholder="e.g. Which planet has the highest surface temperature?"
            helperText={`${textLength}/1000`}
            error={errors.text?.message}
            maxLength={1000}
            {...register('text', {
              required: 'Enter the question.',
              validate: (t) => t.trim().length >= 3 || 'Question must be at least 3 characters.',
            })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Question type"
              {...register('type', { onChange: (e) => onTypeChange(e.target.value as QuestionType) })}
            >
              {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
            <Select label="Subject" required error={errors.subjectId?.message} {...register('subjectId', { required: 'Choose a subject.' })}>
              <option value="">Select subject…</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          {isImage && (
            <Input
              label="Image URL"
              required
              type="url"
              inputMode="url"
              leftIcon={<ImageIcon className="h-4 w-4" />}
              placeholder="https://…/picture.png"
              helperText="Link to the picture students will see with the question."
              error={errors.image?.message}
              {...register('image', {
                validate: (u) => !isImage || /^https?:\/\/\S+$/i.test(u.trim()) || 'Enter a valid image link starting with http(s)://',
              })}
            />
          )}
        </section>

        {/* ── Accepted answers (typed questions) ── */}
        {isTyped && (
          <section className="space-y-3" aria-labelledby="sec-accepted">
            <h3 id="sec-accepted" className="eyebrow">Accepted answers</h3>
            <Textarea
              label="Accepted answers"
              required
              rows={4}
              placeholder={'One answer per line, for example:\nNew Delhi\nDelhi'}
              helperText={
                type === 'fill_blank'
                  ? 'Write the blank as ____ in the question text. Capitals, spaces and punctuation are ignored, and digits in Hindi, Marathi or English match each other.'
                  : 'Capitals, spaces and punctuation are ignored, and digits in Hindi, Marathi or English match each other. Add every spelling you accept.'
              }
              {...register('accepted')}
            />
            {answerError && (
              <p role="alert" className="text-xs font-medium text-danger-text ">
                {answerError}
              </p>
            )}
          </section>
        )}

        {/* ── Answers ── */}
        {!isTyped && (
        <section className="space-y-3" aria-labelledby="sec-answers">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 id="sec-answers" className="eyebrow">Answer options</h3>
              <p className="mt-1 text-xs text-ink-muted ">{optionHint}</p>
            </div>
            {!isTrueFalse && fields.length < MAX_OPTIONS && (
              <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => append({ text: '' })}>
                Add option
              </Button>
            )}
          </div>

          <ul className="space-y-2.5" role={isSingleAnswer(type) ? 'radiogroup' : 'group'} aria-label="Answer options">
            {fields.map((field, index) => {
              const isCorrect = correct.includes(index);
              const optError = errors.options?.[index]?.text?.message;
              return (
                <li key={field.id}>
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      role={isSingleAnswer(type) ? 'radio' : 'checkbox'}
                      aria-checked={isCorrect}
                      aria-label={`Option ${letter(index)}${isCorrect ? ', correct answer' : ''}`}
                      onClick={() => toggleCorrect(index)}
                      className={cn(
                        'mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-card border-2 text-sm font-bold transition',
                        isCorrect
                          ? 'border-success/40 bg-success text-surface shadow-sm'
                          : 'border-line-strong bg-surface text-ink-body hover:border-success/40 hover:text-success '
                      )}
                    >
                      {isCorrect ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : letter(index)}
                    </button>
                    <div className="min-w-0 flex-1">
                      <Controller
                        control={control}
                        name={`options.${index}.text` as const}
                        rules={{ validate: (t) => t.trim().length > 0 || `Option ${letter(index)} is empty.` }}
                        render={({ field: f }) => (
                          <Input
                            aria-label={`Option ${letter(index)} text`}
                            placeholder={`Option ${letter(index)}`}
                            readOnly={isTrueFalse}
                            error={optError}
                            className={cn(isCorrect && 'border-success/30')}
                            {...f}
                          />
                        )}
                      />
                    </div>
                    {!isTrueFalse && fields.length > MIN_OPTIONS && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove option ${letter(index)}`}
                        onClick={() => removeOption(index)}
                        className="mt-0.5 h-10 px-2.5 text-ink-muted hover:text-danger-text"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {answerError && (
            <p role="alert" className="text-xs font-medium text-danger-text ">
              {answerError}
            </p>
          )}
        </section>
        )}

        {/* ── Settings ── */}
        <section className="space-y-4" aria-labelledby="sec-settings">
          <h3 id="sec-settings" className="eyebrow">Settings</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Level" {...register('educationLevel')}>
              {EDUCATION_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
            <Select label="Difficulty" {...register('difficulty')}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
            </Select>
            <Select label="Visibility" {...register('status')}>
              <option value="published">Published</option>
              <option value="draft">Draft (only me)</option>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Points"
              type="number"
              inputMode="numeric"
              min={10}
              max={1000}
              error={errors.points?.message}
              {...register('points', {
                valueAsNumber: true,
                validate: (n) => (Number.isInteger(n) && n >= 10 && n <= 1000) || 'Enter a whole number from 10 to 1000.',
              })}
            />
            <Input
              label="Time limit (seconds)"
              type="number"
              inputMode="numeric"
              min={5}
              max={300}
              error={errors.timeLimit?.message}
              {...register('timeLimit', {
                valueAsNumber: true,
                validate: (n) => (Number.isInteger(n) && n >= 5 && n <= 300) || 'Enter 5 to 300 seconds.',
              })}
            />
          </div>
          <Textarea
            label="Explanation (optional)"
            rows={2}
            placeholder="Shown to students after they answer, to explain the correct answer."
            {...register('explanation')}
          />
        </section>
      </form>
    </Modal>
  );
}
