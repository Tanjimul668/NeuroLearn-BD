import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import {
  getGames,
  getGameDetails,
  startGame,
  submitAnswer,
  getHistory,
  getSummary,
  getProgress
} from '../controllers/gamesApiController.js';

const router = Router();

// All game endpoints require authentication
router.use(authenticateToken);
router.use(requireRole('Parent', 'Teacher', 'Admin'));

// List games — pass ?childId= to lock the list to that child's own level
router.get('/', getGames);

// Get game summary for a child (all levels, for history views)
router.get('/summary', getSummary);

// Get a child's progress through their current level's games
router.get('/level-progress', getProgress);

// Get a specific game with full config
router.get('/:id', getGameDetails);

// Start a new game attempt
router.post('/:id/start', startGame);

// Submit an answer for a game round
router.post('/:id/attempts/:attemptId/answer', submitAnswer);

// Get attempt history on a specific game
router.get('/:id/history', getHistory);

export default router;
