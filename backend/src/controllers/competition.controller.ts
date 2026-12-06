import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as competitionService from '../services/competition.service.js';
import { pageParams, stringParam } from '../utils/pagination.js';

export const getCompetitions = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = pageParams(req.query, 12, 50);
  const result = await competitionService.getCompetitions({
    category: stringParam(req.query.category),
    status: stringParam(req.query.status),
    participationMode: stringParam(req.query.mode),
    page,
    limit,
  });
  res.status(200).json({ success: true, data: result.competitions, meta: result.meta });
});

export const getCompetitionById = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const competition = await competitionService.getCompetitionById(id);
  res.status(200).json({ success: true, data: competition });
});

export const registerForCompetition = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId : undefined;
  const registration = await competitionService.registerForCompetition(
    id,
    req.user!.userId,
    teamId
  );
  res.status(201).json({ success: true, data: registration });
});

export const getUserRegistrations = asyncHandler(async (req: Request, res: Response) => {
  const registrations = await competitionService.getUserRegistrations(req.user!.userId);
  res.status(200).json({ success: true, data: registrations });
});
