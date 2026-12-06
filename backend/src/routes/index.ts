import { Router, type Request, type Response } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import teamRoutes from './team.routes.js';
import invitationRoutes from './invitation.routes.js';
import competitionRoutes from './competition.routes.js';
import categoryRoutes from './category.routes.js';
import notificationRoutes from './notification.routes.js';
import questionRoutes from './question.routes.js';
import adminRoutes from './admin.routes.js';
import gameRoutes from './game.routes.js';
import resultRoutes from './result.routes.js';
import certificateRoutes from './certificate.routes.js';
import donationRoutes from './donation.routes.js';
import quizRoutes from './quiz.routes.js';
import soloRoutes from './solo.routes.js';
import classRoutes from './class.routes.js';
import assignmentRoutes from './assignment.routes.js';
import configRoutes from './config.routes.js';
import { requireFeature } from '../middleware/featureFlag.js';

const router = Router();

/**
 * GET /api/health
 * Basic health check endpoint.
 */
router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Mount modular sub-routers
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/config', configRoutes);
router.use('/teams', requireFeature('teams'), teamRoutes);
router.use('/invitations', requireFeature('teams'), invitationRoutes);
router.use('/competitions', competitionRoutes);
router.use('/categories', categoryRoutes);
router.use('/notifications', notificationRoutes);
router.use('/questions', questionRoutes);
router.use('/admin', adminRoutes);
router.use('/game', gameRoutes);
router.use('/results', resultRoutes);
router.use('/certificates', certificateRoutes);
router.use('/donations', requireFeature('donations'), donationRoutes);
router.use('/quizzes', quizRoutes);
router.use('/solo', soloRoutes);
router.use('/classes', classRoutes);
router.use('/assignments', assignmentRoutes);

export default router;
