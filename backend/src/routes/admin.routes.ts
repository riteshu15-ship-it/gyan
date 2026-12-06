import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as adminController from '../controllers/admin.controller.js';
import { validate } from '../middleware/validate.js';
import { createTeacherSchema, updateRoleSchema } from '../validators/quiz.validator.js';
import * as donationController from '../controllers/donation.controller.js';
import { requireFeature } from '../middleware/featureFlag.js';
import { updateUserStatusSchema } from '../validators/user.validator.js';
import {
  assignQuestionsSchema,
  competitionStatusSchema,
  createCompetitionSchema,
  updateCompetitionSchema,
} from '../validators/competition.validator.js';

const router = Router();

router.use(authenticate);

// Competitions: teachers, admins and superAdmins. Teachers manage only the ones they created
// (the service enforces that); admins and superAdmins manage all of them.
const competitionManagers = authorize('teacher', 'admin', 'superAdmin');
router.get('/competitions', competitionManagers, adminController.listManagedCompetitions);
router.post('/competitions', competitionManagers, validate(createCompetitionSchema), adminController.createCompetition);
router.patch('/competitions/:id', competitionManagers, validate(updateCompetitionSchema), adminController.updateCompetition);
router.patch(
  '/competitions/:id/status',
  competitionManagers,
  validate(competitionStatusSchema),
  adminController.updateCompetitionStatus
);
router.post(
  '/competitions/:id/questions',
  competitionManagers,
  validate(assignQuestionsSchema),
  adminController.assignQuestions
);
router.get('/competitions/:id/questions', competitionManagers, adminController.getCompetitionQuestions);

// Everything below is for admins and superAdmins only
router.use(authorize('admin', 'superAdmin'));

// Dashboard stats
router.get('/stats', adminController.getStats);

// Users management
router.get('/users', adminController.getUsers);
router.patch('/users/:id/role', authorize('superAdmin'), validate(updateRoleSchema), adminController.updateUserRole);

// Teachers: only a superAdmin can add or invite them
router.get('/teachers', adminController.listTeachers);
router.post('/teachers', authorize('superAdmin'), validate(createTeacherSchema), adminController.createTeacher);
router.post('/teachers/:id/resend-invite', authorize('superAdmin'), adminController.resendTeacherInvite);
router.patch('/users/:id/status', validate(updateUserStatusSchema), adminController.toggleUserStatus);

// Audit logs
router.get('/audit-logs', adminController.getAuditLogs);

// Donation settings
router.get('/donations/settings', requireFeature('donations'), donationController.getSettings);
router.put('/donations/settings', requireFeature('donations'), donationController.updateSettings);

export default router;
