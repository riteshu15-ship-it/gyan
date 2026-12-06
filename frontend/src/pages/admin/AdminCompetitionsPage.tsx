import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Archive, CheckCircle, Layers, Pencil, Play, Plus, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CompetitionFormModal } from '@/components/competitions/CompetitionFormModal';
import { useAuth } from '@/hooks/useAuth';
import { apiError } from '@/lib/quiz';
import type { ManagedCompetition } from '@/lib/competitionForm';
import api from '@/config/api';

interface QuestionOptionItem {
  _id: string;
  text: string;
  type: string;
  difficulty: string;
}

/** Typed-answer questions are for quizzes and practice; live games are answered by tapping options. */
const isTappable = (q: QuestionOptionItem) => q.type !== 'text_answer' && q.type !== 'fill_blank';

const statusVariant = (s: ManagedCompetition['status']) =>
  s === 'Live' ? 'success' : s === 'Registration Open' ? 'warning' : s === 'Completed' ? 'info' : 'default';

const istDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function AdminCompetitionsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [competitions, setCompetitions] = useState<ManagedCompetition[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Create / edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedCompetition | null>(null);

  // Assign questions dialog
  const [assignComp, setAssignComp] = useState<ManagedCompetition | null>(null);
  const [availableQuestions, setAvailableQuestions] = useState<QuestionOptionItem[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [assigning, setAssigning] = useState(false);

  const fetchCompetitions = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      // Teachers get their own competitions; admins get all (including Drafts)
      const { data } = await api.get('/admin/competitions');
      setCompetitions((data.data ?? []) as ManagedCompetition[]);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompetitions();
  }, [fetchCompetitions]);

  const handleStatusTransition = async (competitionId: string, nextStatus: string) => {
    try {
      await api.patch(`/admin/competitions/${competitionId}/status`, { status: nextStatus });
      toast.success(`Competition moved to ${nextStatus}.`);
      fetchCompetitions();
    } catch (err) {
      toast.error(apiError(err, 'Status change failed.'));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (comp: ManagedCompetition) => {
    setEditing(comp);
    setFormOpen(true);
  };

  const openAssignModal = async (comp: ManagedCompetition) => {
    setAssignComp(comp);
    setAvailableQuestions([]);
    try {
      const [bankRes, assignedRes] = await Promise.all([
        api.get('/questions', { params: { educationLevel: comp.category, limit: 100 } }),
        api.get(`/admin/competitions/${comp._id}/questions`),
      ]);
      setAvailableQuestions(((bankRes.data.data ?? []) as QuestionOptionItem[]).filter(isTappable));
      const assigned = (assignedRes.data.data ?? []) as Array<{ questionId?: { _id?: string } | string }>;
      setSelectedQuestionIds(assigned.map((q) => (typeof q.questionId === 'string' ? q.questionId : q.questionId?._id ?? '')).filter(Boolean));
    } catch (err) {
      toast.error(apiError(err, 'Could not load questions.'));
      setAssignComp(null);
    }
  };

  const handleAssignSubmit = async () => {
    if (!assignComp) return;
    try {
      setAssigning(true);
      await api.post(`/admin/competitions/${assignComp._id}/questions`, { questionIds: selectedQuestionIds });
      toast.success(`${selectedQuestionIds.length} questions added to the competition.`);
      setAssignComp(null);
      fetchCompetitions();
    } catch (err) {
      toast.error(apiError(err, 'Could not save the questions.'));
    } finally {
      setAssigning(false);
    }
  };

  const toggleQuestionSelection = (qId: string) =>
    setSelectedQuestionIds((prev) => (prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]));

  /** Buttons for one competition: edit, the next status step, and questions. */
  const actions = (comp: ManagedCompetition) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button size="sm" variant="ghost" onClick={() => openEdit(comp)} leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden />}>
        Edit
      </Button>
      {comp.status === 'Draft' && (
        <Button size="sm" variant="secondary" onClick={() => handleStatusTransition(comp._id, 'Registration Open')}>
          Open registration
        </Button>
      )}
      {comp.status === 'Registration Open' && (
        <Button size="sm" variant="secondary" onClick={() => handleStatusTransition(comp._id, 'Registration Closed')}>
          Close registration
        </Button>
      )}
      {comp.status === 'Registration Closed' && (
        <Button size="sm" variant="secondary" onClick={() => handleStatusTransition(comp._id, 'Registration Open')}>
          Reopen registration
        </Button>
      )}
      {comp.status === 'Registration Closed' && (
        <Button size="sm" onClick={() => handleStatusTransition(comp._id, 'Live')} leftIcon={<Play className="h-3.5 w-3.5" aria-hidden />}>
          Start live
        </Button>
      )}
      {comp.status === 'Live' && (
        <Button size="sm" variant="secondary" onClick={() => handleStatusTransition(comp._id, 'Completed')} leftIcon={<CheckCircle className="h-3.5 w-3.5 text-success" aria-hidden />}>
          Finish
        </Button>
      )}
      {comp.status === 'Completed' && (
        <Button size="sm" variant="ghost" onClick={() => handleStatusTransition(comp._id, 'Archived')} leftIcon={<Archive className="h-3.5 w-3.5" aria-hidden />}>
          Archive
        </Button>
      )}
      {['Draft', 'Registration Open', 'Registration Closed'].includes(comp.status) && (
        <Button size="sm" variant="ghost" onClick={() => openAssignModal(comp)} leftIcon={<Layers className="h-3.5 w-3.5 text-primary" aria-hidden />}>
          Questions
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow">{isTeacher ? 'Quiz Studio' : 'Admin'}</p>
          <h1 className="page-title">Competitions</h1>
          <p className="page-subtitle">
            {isTeacher
              ? 'Create competitions for your students and manage the ones you created.'
              : 'Create and edit competitions, move them through their stages and choose their questions.'}
          </p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" aria-hidden />}>
          Create competition
        </Button>
      </header>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading competitions">
          <Skeleton variant="rectangular" height={72} />
          <Skeleton variant="rectangular" height={72} />
          <Skeleton variant="rectangular" height={72} />
        </div>
      ) : failed ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
          <p className="text-sm text-ink-body">We could not load the competitions.</p>
          <Button variant="secondary" onClick={fetchCompetitions}>
            Try again
          </Button>
        </Card>
      ) : competitions.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={isTeacher ? 'You have not created a competition yet' : 'No competitions yet'}
          description="Create one, add questions, then open registration."
          actionLabel="Create competition"
          onAction={openCreate}
        />
      ) : (
        <>
          {/* Phones: one card per competition */}
          <ul className="space-y-3 md:hidden">
            {competitions.map((comp) => (
              <li key={comp._id} className="glass space-y-3 rounded-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-semibold text-ink">{comp.name}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">Starts {istDateTime(comp.startAt)} IST</p>
                  </div>
                  <Badge variant={statusVariant(comp.status)} size="sm">
                    {comp.status}
                  </Badge>
                </div>
                <p className="text-xs text-ink-muted">
                  {comp.category} · {comp.participationMode === 'individual' ? 'Solo' : `Teams of ${comp.allowedTeamSize}`} · {comp.numberOfQuestions} questions, {comp.timePerQuestionSeconds}s each
                </p>
                {actions(comp)}
              </li>
            ))}
          </ul>

          {/* Tablet and desktop: table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Competition</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Questions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {competitions.map((comp) => (
                  <TableRow key={comp._id}>
                    <TableCell>
                      <p className="line-clamp-2 max-w-xs font-semibold text-ink">{comp.name}</p>
                      <p className="text-xs text-ink-muted">Starts {istDateTime(comp.startAt)} IST</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">{comp.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{comp.participationMode === 'individual' ? 'Solo' : `Teams of ${comp.allowedTeamSize}`}</TableCell>
                    <TableCell className="text-xs">
                      {comp.numberOfQuestions} ({comp.timePerQuestionSeconds}s each)
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(comp.status)}>{comp.status}</Badge>
                    </TableCell>
                    <TableCell>{actions(comp)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <CompetitionFormModal
        open={formOpen}
        competition={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          fetchCompetitions();
        }}
      />

      {assignComp && (
        <Modal
          open
          onClose={() => setAssignComp(null)}
          size="lg"
          title={`Questions for ${assignComp.name}`}
          description={`${selectedQuestionIds.length} selected from the ${assignComp.category} bank. Typed-answer questions are not shown because live games use tap-to-answer.`}
          footer={
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setAssignComp(null)} disabled={assigning}>
                Cancel
              </Button>
              <Button onClick={handleAssignSubmit} loading={assigning} disabled={selectedQuestionIds.length === 0}>
                Save questions
              </Button>
            </div>
          }
        >
          {availableQuestions.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No tap-to-answer questions found for {assignComp.category}. Add some to the question bank first.
            </p>
          ) : (
            <ul className="divide-y divide-line" aria-label="Available questions">
              {availableQuestions.map((q) => {
                const checked = selectedQuestionIds.includes(q._id);
                return (
                  <li key={q._id}>
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-input px-3 py-2 hover:bg-surface-muted">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestionSelection(q._id)}
                        className="h-5 w-5 shrink-0 rounded border-line-strong accent-primary"
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 block text-sm font-medium text-ink">{q.text}</span>
                        <span className="text-xs capitalize text-ink-muted">{q.difficulty}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
