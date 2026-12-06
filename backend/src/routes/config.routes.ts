import { Router, type Request, type Response } from 'express';
import { getFeatureFlags } from '../middleware/featureFlag.js';

const router = Router();

/** GET /api/config/features: public, lets the web and Android apps hide disabled features. */
router.get('/features', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: getFeatureFlags() });
});

export default router;
