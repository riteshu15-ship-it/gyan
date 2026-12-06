import { z } from 'zod';

const isoDate = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date and time')
  .transform((v) => new Date(v));

const scoringSchema = z
  .object({
    basePoints: z.number().int().min(1).max(1000),
    speedBonusMax: z.number().int().min(0).max(1000),
    penaltyWrong: z.number().int().min(0).max(1000), // points lost for a wrong answer
  })
  .partial();

/** Only these fields are accepted. `status` and `createdBy` can never be set through create or edit. */
const competitionFields = {
  name: z.string().trim().min(3, 'Name must be at least 3 characters').max(120),
  description: z.string().trim().min(3, 'Add a short description').max(2000),
  logo: z.string().trim().url().max(500).optional(),
  category: z.string().trim().min(1, 'Choose an education level').max(80),
  startAt: isoDate,
  endAt: isoDate,
  registrationDeadline: isoDate,
  participationMode: z.enum(['individual', 'team']),
  allowedTeamSize: z.coerce.number().refine((n) => [1, 2, 4, 6].includes(n), 'Team size must be 1, 2, 4 or 6'),
  numberOfQuestions: z.coerce.number().int().min(1).max(200),
  timePerQuestionSeconds: z.coerce.number().int().min(5).max(600),
  questionSelection: z.enum(['fixed', 'random']),
  scoringConfig: scoringSchema.optional(),
  tieBreakRules: z.enum(['fastestTime', 'accuracy', 'submissionOrder']),
  maxTeams: z.coerce.number().int().min(1).max(100000).optional(),
  maxPlayers: z.coerce.number().int().min(1).max(1000000).optional(),
  rulesText: z.string().trim().max(5000).optional(),
};

const datesInOrder = (d: { startAt?: Date; endAt?: Date; registrationDeadline?: Date }, ctx: z.RefinementCtx) => {
  if (d.startAt && d.endAt && d.endAt <= d.startAt) {
    ctx.addIssue({ code: 'custom', path: ['endAt'], message: 'End must be after the start' });
  }
  if (d.registrationDeadline && d.startAt && d.registrationDeadline > d.startAt) {
    ctx.addIssue({ code: 'custom', path: ['registrationDeadline'], message: 'Registration must close before the competition starts' });
  }
};

export const createCompetitionSchema = z
  .object({
    ...competitionFields,
    // The form may omit these; they get the same defaults the model uses
    questionSelection: competitionFields.questionSelection.default('random'),
    tieBreakRules: competitionFields.tieBreakRules.default('fastestTime'),
    participationMode: competitionFields.participationMode.default('team'),
  })
  .strict()
  .superRefine(datesInOrder);

export const updateCompetitionSchema = z.object(competitionFields).partial().strict().superRefine(datesInOrder);

export type CreateCompetitionInput = z.infer<typeof createCompetitionSchema>;
export type UpdateCompetitionInput = z.infer<typeof updateCompetitionSchema>;

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid question id');

export const competitionStatusSchema = z.object({
  status: z.enum(['Draft', 'Registration Open', 'Registration Closed', 'Live', 'Completed', 'Archived']),
});

export const assignQuestionsSchema = z.object({
  questionIds: z
    .array(objectId)
    .min(1, 'Choose at least one question')
    .max(200)
    .refine((ids) => new Set(ids).size === ids.length, 'A question can only be added once'),
});
