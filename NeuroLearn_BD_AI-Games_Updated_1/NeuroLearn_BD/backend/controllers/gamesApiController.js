import {
  listGames,
  getGame,
  startGameAttempt,
  submitGameAnswer,
  getGameHistory,
  getGameSummary,
  getLevelProgress
} from '../services/gamesService.js';

/**
 * GET /api/games
 * List all active games. Optionally include child's recent attempts if childId provided.
 */
export async function getGames(req, res, next) {
  try {
    const childId = req.query.childId ? Number(req.query.childId) : null;
    const games = await listGames(childId);
    res.json({ games });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/games/:id
 * Get a single game with full config and instructions.
 */
export async function getGameDetails(req, res, next) {
  try {
    const game = await getGame(Number(req.params.id));
    res.json({ game });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/games/:id/start
 * Start a new game attempt. Returns attemptId and first round content.
 * Body: { childId: number }
 */
export async function startGame(req, res, next) {
  try {
    const { childId } = req.body || {};
    if (!childId) {
      return res.status(400).json({ message: 'childId is required' });
    }

    const result = await startGameAttempt(Number(childId), Number(req.params.id));
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/games/:id/attempts/:attemptId/answer
 * Submit an answer for a game round.
 * Body: { childId: number, roundNumber: number, userAnswer: any }
 */
export async function submitAnswer(req, res, next) {
  try {
    const { childId, roundNumber, userAnswer } = req.body || {};
    if (!childId || !roundNumber || userAnswer === undefined) {
      return res.status(400).json({ message: 'childId, roundNumber, and userAnswer are required' });
    }

    const result = await submitGameAnswer(
      Number(req.params.attemptId),
      Number(childId),
      Number(req.params.id),
      Number(roundNumber),
      userAnswer
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/games/:id/history
 * Get a child's attempt history on a specific game.
 * Query: childId
 */
export async function getHistory(req, res, next) {
  try {
    const childId = req.query.childId ? Number(req.query.childId) : null;
    if (!childId) {
      return res.status(400).json({ message: 'childId query parameter is required' });
    }

    const history = await getGameHistory(childId, Number(req.params.id));
    res.json({ history });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/games/summary
 * Get a summary of a child's game progress across all games.
 * Query: childId
 */
export async function getSummary(req, res, next) {
  try {
    const childId = req.query.childId ? Number(req.query.childId) : null;
    if (!childId) {
      return res.status(400).json({ message: 'childId query parameter is required' });
    }

    const summary = await getGameSummary(childId);
    res.json({ summary });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/games/level-progress
 * Get how far a child has progressed through the 3 games unlocked for
 * their current age level (used for the "X of 3 games passed" bar).
 * Query: childId
 */
export async function getProgress(req, res, next) {
  try {
    const childId = req.query.childId ? Number(req.query.childId) : null;
    if (!childId) {
      return res.status(400).json({ message: 'childId query parameter is required' });
    }

    const progress = await getLevelProgress(childId);
    res.json({ progress });
  } catch (error) {
    next(error);
  }
}
