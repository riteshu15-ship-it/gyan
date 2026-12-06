import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export type FeatureName = 'donations' | 'teams';

/** Reads the flag at call time so tests (and a restart with new env) behave predictably. */
export function isFeatureEnabled(feature: FeatureName): boolean {
  return feature === 'donations' ? env.FEATURE_DONATIONS : env.FEATURE_TEAMS;
}

export function getFeatureFlags(): Record<FeatureName, boolean> {
  return {
    donations: isFeatureEnabled('donations'),
    teams: isFeatureEnabled('teams'),
  };
}

/**
 * Blocks a route group while its feature flag is off.
 * Responds like an unknown route (404) so a disabled feature is indistinguishable from one that never existed.
 */
export function requireFeature(feature: FeatureName) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    if (isFeatureEnabled(feature)) {
      next();
      return;
    }
    next(new AppError(`The ${feature} feature is not enabled`, 404, 'FEATURE_DISABLED'));
  };
}
