import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { answerQuestion, completeLearningSession, getCategories, getCatalog, getLevels, startSession } from '../controllers/learningApiController.js';

const router = Router();

router.get('/catalog', getCatalog);
router.get('/levels', getLevels);
router.get('/categories', getCategories);
router.post('/sessions/start', authenticateToken, requireRole('Parent', 'Teacher', 'Admin'), startSession);
router.post('/sessions/:id/answer', authenticateToken, requireRole('Parent', 'Teacher', 'Admin'), answerQuestion);
router.post('/sessions/:id/complete', authenticateToken, requireRole('Parent', 'Teacher', 'Admin'), completeLearningSession);

export default router;