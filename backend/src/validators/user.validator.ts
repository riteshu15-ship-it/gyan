import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  institution: z.string().trim().max(150).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  educationLevel: z.string().trim().min(1).max(80).optional(),
  /** Privacy: appear as "Anonymous player" on public leaderboards */
  hideFromLeaderboards: z.boolean().optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm'),
});

/** Admin: activate or deactivate an account. */
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
