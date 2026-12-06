import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiError } from '@/lib/quiz';
import api from '@/config/api';
import {
  EDUCATION_LEVELS,
  changedPayload,
  defaultFormValues,
  editableFormFields,
  toPayload,
  valuesFromCompetition,
  type CompetitionFormValues,
  type ManagedCompetition,
} from '@/lib/competitionForm';

interface Props {
  open: boolean;
  /** The competition being edited, or null to create a new one */
  competition: ManagedCompetition | null;
  onClose: () => void;
  onSaved: () => void;
}

const LOCKED_HINT = 'Locked once registration opens, so players enter the contest they signed up for.';

/** One form for creating and editing a competition. Fields that can no longer change are disabled. */
export function CompetitionFormModal({ open, competition, onClose, onSaved }: Props) {
  const editing = competition !== null;
  const editable = new Set<string>(editing ? editableFormFields(competition.status) : Object.keys(defaultFormValues()));
  const lock = (field: keyof CompetitionFormValues) => !editable.has(field);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CompetitionFormValues>({ defaultValues: defaultFormValues() });

  // Load the right values each time the dialog opens
  useEffect(() => {
    if (open) reset(competition ? valuesFromCompetition(competition) : defaultFormValues());
  }, [open, competition, reset]);

  const mode = watch('participationMode');
  const fieldHint = (field: keyof CompetitionFormValues) => (editing && lock(field) ? LOCKED_HINT : undefined);

  const onSubmit = async (values: CompetitionFormValues) => {
    if (new Date(values.endAt) <= new Date(values.startAt)) {
      toast.error('The end time must be after the start time.');
      return;
    }
    if (new Date(values.registrationDeadline) > new Date(values.startAt)) {
      toast.error('Registration must close before the competition starts.');
      return;
    }
    try {
      if (competition) {
        const initial = valuesFromCompetition(competition);
        const changes = changedPayload(initial, values, competition.status);
        if (Object.keys(changes).length === 0) {
          toast.info('Nothing to save: no changes were made.');
          return;
        }
        await api.patch(`/admin/competitions/${competition._id}`, changes);
        toast.success('Competition updated.');
      } else {
        const payload = toPayload(values);
        // A solo competition is a squad of one
        if (values.participationMode === 'individual') payload.allowedTeamSize = 1;
        if (!values.rulesText.trim()) delete payload.rulesText;
        await api.post('/admin/competitions', {
          ...payload,
          scoringConfig: { basePoints: 100, speedBonusMax: 50, penaltyWrong: 0 },
        });
        toast.success('Competition created as a Draft.');
      }
      onSaved();
    } catch (err) {
      toast.error(apiError(err, editing ? 'Could not save the changes.' : 'Could not create the competition.'));
    }
  };

  const formId = 'competition-form';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? 'Edit competition' : 'Create competition'}
      description={
        editing
          ? `Status: ${competition.status}. ${editable.size < 11 ? 'Some settings are locked at this stage.' : 'Every setting can be changed while it is a Draft.'}`
          : 'It starts as a Draft. Add questions, then open registration when you are ready.'
      }
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {editing ? 'Save changes' : 'Create draft'}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Competition name"
          placeholder="e.g. All-India Physics Olympiad 2026"
          required
          disabled={lock('name')}
          error={errors.name?.message}
          {...register('name', { required: 'Enter a name', minLength: { value: 3, message: 'Use at least 3 characters' }, maxLength: { value: 120, message: 'Keep it under 120 characters' } })}
        />

        <Input
          label="Description"
          placeholder="What is this competition about?"
          required
          disabled={lock('description')}
          error={errors.description?.message}
          {...register('description', { required: 'Add a short description' })}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select label="Education level" disabled={lock('category')} helperText={fieldHint('category')} {...register('category')}>
            {EDUCATION_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </Select>
          <Select label="Who plays" disabled={lock('participationMode')} helperText={fieldHint('participationMode')} {...register('participationMode')}>
            <option value="individual">Individual (solo)</option>
            <option value="team">Teams</option>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {mode === 'team' && (
            <Select label="Team size" disabled={lock('allowedTeamSize')} {...register('allowedTeamSize')}>
              <option value="2">2 players</option>
              <option value="4">4 players</option>
              <option value="6">6 players</option>
            </Select>
          )}
          <Input
            label="Number of questions"
            type="number"
            min={1}
            max={200}
            disabled={lock('numberOfQuestions')}
            error={errors.numberOfQuestions?.message}
            {...register('numberOfQuestions', { required: 'Required', min: { value: 1, message: 'At least 1' }, max: { value: 200, message: 'At most 200' } })}
          />
          <Input
            label="Seconds per question"
            type="number"
            min={5}
            max={600}
            disabled={lock('timePerQuestionSeconds')}
            error={errors.timePerQuestionSeconds?.message}
            {...register('timePerQuestionSeconds', { required: 'Required', min: { value: 5, message: 'At least 5' }, max: { value: 600, message: 'At most 600' } })}
          />
        </div>

        <Select
          label="If scores are tied"
          disabled={lock('tieBreakRules')}
          helperText={fieldHint('tieBreakRules') ?? 'Used to order players with the same score.'}
          {...register('tieBreakRules')}
        >
          <option value="fastestTime">Faster total time ranks higher</option>
          <option value="accuracy">Higher accuracy ranks higher</option>
          <option value="submissionOrder">Earlier finish ranks higher</option>
        </Select>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Registration closes (IST)"
            type="datetime-local"
            required
            disabled={lock('registrationDeadline')}
            error={errors.registrationDeadline?.message}
            {...register('registrationDeadline', { required: 'Choose a date and time' })}
          />
          <Input
            label="Starts (IST)"
            type="datetime-local"
            required
            disabled={lock('startAt')}
            error={errors.startAt?.message}
            {...register('startAt', { required: 'Choose a date and time' })}
          />
          <Input
            label="Ends (IST)"
            type="datetime-local"
            required
            disabled={lock('endAt')}
            error={errors.endAt?.message}
            {...register('endAt', { required: 'Choose a date and time' })}
          />
        </div>

        <Textarea
          label="Rules shown to players (optional)"
          rows={4}
          placeholder="Anything players should know before they join"
          disabled={lock('rulesText')}
          {...register('rulesText')}
        />
      </form>
    </Modal>
  );
}
