import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import {
  startLesson,
  lessonStatus,
  videoProgress,
  updateProgress,
  answerQuestion,
  completeLesson,
  parentSummary
} from '../controllers/aiVideoLearningController.js';

const router = Router();

// Same auth pattern as every other child-facing route (learningApiRoutes.js,
// childApiRoutes.js) — a valid parent/teacher/admin token is required, and the
// actual child/level lookup always happens server-side (see controller notes).
router.use(authenticateToken);
router.use(requireRole('Parent', 'Teacher', 'Admin'));

router.post('/lessons/start', startLesson);
router.get('/lessons/:lessonId', lessonStatus);
router.get('/progress/:childId/:lessonId', videoProgress);
router.post('/progress/:childId/:lessonId/scene', updateProgress);
router.post('/progress/:childId/:lessonId/answer', answerQuestion);
router.post('/progress/:childId/:lessonId/complete', completeLesson);
router.get('/parent-summary/:childId', parentSummary);

export default router;
