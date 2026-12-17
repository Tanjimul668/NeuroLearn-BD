import { query } from '../config/db.js';
import { getGameConfig, GAME_MAX_SCORE, GAME_PASSING_SCORE } from '../data/gamesConfig.js';


export async function listGames(childId = null) {
  let ageGroupFilter = null;

  if (childId) {
    const childRows = await query('SELECT age_group_code FROM children WHERE id = ?', [Number(childId)]);
    if (!childRows.length) {
      const error = new Error('Child not found.');
      error.status = 404;
      throw error;
    }
    ageGroupFilter = childRows[0].age_group_code;
  }

  const games = ageGroupFilter
    ? await query(
        'SELECT id, code, title, description, game_type, age_group_code, difficulty, is_active, sort_order FROM games WHERE is_active = 1 AND age_group_code = ? ORDER BY sort_order, id',
        [ageGroupFilter]
      )
    : await query(
        'SELECT id, code, title, description, game_type, age_group_code, difficulty, is_active, sort_order FROM games WHERE is_active = 1 ORDER BY sort_order, id'
      );

  if (!childId) {
    return games.map(normalizeGame);
  }

  // Fetch recent attempts for this child
  const results = await query(
    `SELECT game_id, COUNT(*) as total_attempts, SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct_attempts
     FROM game_attempts WHERE child_id = ? GROUP BY game_id`,
    [Number(childId)]
  ).catch(() => []);

  const attemptsMap = {};
  results.forEach((r) => {
    attemptsMap[r.game_id] = { total: r.total_attempts, correct: r.correct_attempts };
  });

  return games.map((g) => ({
    ...normalizeGame(g),
    myAttempts: attemptsMap[g.id] || { total: 0, correct: 0 }
  }));
}

/**
 * Get a single game by ID with instructions and config.
 */
export async function getGame(gameId) {
  const games = await query('SELECT * FROM games WHERE id = ?', [Number(gameId)]);
  if (!games.length) {
    const error = new Error('Game not found.');
    error.status = 404;
    throw error;
  }

  const game = games[0];
  const config = getGameConfig(game.code);

  return {
    ...normalizeGame(game),
    instructions: game.instructions,
    config
  };
}

/**
 * Start a game attempt. This creates a new game_attempts row and generates
 * the first round of content.
 * A child can only start a game that belongs to their own age level — this
 * is the "level lock": trying to play a game from another level is rejected.
 */
export async function startGameAttempt(childId, gameId) {
  const childRows = await query('SELECT id, age, age_group_code FROM children WHERE id = ?', [Number(childId)]);
  if (!childRows.length) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }
  const child = childRows[0];

  const gameRows = await query(
    'SELECT id, code, title, description, game_type, age_group_code, difficulty, is_active FROM games WHERE id = ?',
    [Number(gameId)]
  );
  if (!gameRows.length) {
    const error = new Error('Game not found.');
    error.status = 404;
    throw error;
  }

  const game = gameRows[0];

  if (!game.is_active) {
    const error = new Error('This game is not currently available.');
    error.status = 403;
    throw error;
  }

  if (game.age_group_code !== child.age_group_code) {
    const error = new Error(
      `This game is locked for this child. It belongs to level ${game.age_group_code}, but the child is in level ${child.age_group_code}.`
    );
    error.status = 403;
    throw error;
  }

  const config = getGameConfig(game.code);
  if (!config) {
    const error = new Error('Game configuration not found.');
    error.status = 400;
    throw error;
  }

  // Create a new attempt record
  const startedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const result = await query(
    `INSERT INTO game_attempts (child_id, game_id, started_at)
     VALUES (?, ?, ?)`,
    [Number(childId), Number(gameId), startedAt]
  );

  const attemptId = result.insertId;

  // Generate the first round. Seeding includes attemptId so every new
  // play-through gets different content instead of always repeating the
  // same fruit/color/animal/number for round 1, round 2, etc.
  const firstRound = generateGameRound(config, 1, attemptId);

  return {
    attemptId,
    game: normalizeGame(game),
    round: 1,
    totalRounds: config.rounds,
    roundContent: sanitizeRoundForClient(firstRound)
  };
}

/**
 * Submit an answer/result for a game round. Validates it against the same
 * deterministic round data the round was generated with, updates the
 * attempt, and returns the result + next round (if any).
 *
 * `userAnswer` shape depends on the game type:
 *  - matching / counting / math: a single value (the chosen id/number)
 *  - memory:  { moves, matchedPairs }            (reported once, whole board)
 *  - sort:    { [itemId]: binId, ... }            (final placements)
 *  - sequence:[ buttonId, buttonId, ... ]         (child's tapped sequence)
 *  - order:   [ number, number, ... ]             (child's tapped order)
 */
export async function submitGameAnswer(attemptId, childId, gameId, roundNumber, userAnswer) {
  const attemptRows = await query(
    'SELECT * FROM game_attempts WHERE id = ? AND child_id = ? AND game_id = ?',
    [Number(attemptId), Number(childId), Number(gameId)]
  );

  if (!attemptRows.length) {
    const error = new Error('Game attempt not found.');
    error.status = 404;
    throw error;
  }

  const attempt = attemptRows[0];

  const gameRows = await query('SELECT code FROM games WHERE id = ?', [Number(gameId)]);
  const game = gameRows[0];
  const config = getGameConfig(game.code);

  if (!config) {
    const error = new Error('Game configuration not found.');
    error.status = 400;
    throw error;
  }

  // Regenerate the exact round the child was shown (deterministic from
  // attemptId + roundNumber), then grade the submitted answer against it.
  const expectedRound = generateGameRound(config, roundNumber, attemptId);
  const evalResult = evaluateRound(config, expectedRound, userAnswer);

  const previousScore = attempt.score || 0;
  const newScore = Math.min(GAME_MAX_SCORE, previousScore + evalResult.roundScore);
  const isPassing = newScore >= GAME_PASSING_SCORE;

  let isComplete = false;
  let completedAt = null;
  if (roundNumber >= config.rounds) {
    isComplete = true;
    completedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  }

  const resultStatus = isComplete ? (isPassing ? 'pass' : 'fail') : 'incomplete';

  await query(
    `UPDATE game_attempts
     SET score = ?, result_status = ?, is_correct = ?, completed_at = ?
     WHERE id = ?`,
    [newScore, resultStatus, isPassing ? 1 : 0, completedAt, attemptId]
  );

  const pointsPerRound = Math.round(GAME_MAX_SCORE / config.rounds);
  const correctRoundsApprox = Math.min(config.rounds, Math.round(newScore / pointsPerRound));

  const response = {
    roundNumber,
    correct: evalResult.isCorrect,
    yourAnswer: userAnswer,
    correctAnswer: evalResult.correctAnswer,
    feedback: evalResult.feedback,
    score: newScore,
    correctRounds: correctRoundsApprox,
    totalRounds: config.rounds,
    isComplete,
    isPassing
  };

  if (!isComplete) {
    const nextRound = generateGameRound(config, roundNumber + 1, attemptId);
    response.nextRound = sanitizeRoundForClient(nextRound);
  }

  return response;
}

/**
 * Get the history of a child's attempts on a specific game.
 */
export async function getGameHistory(childId, gameId) {
  const attempts = await query(
    `SELECT id, score, max_score, result_status, completion_time_ms, is_correct, completed_at
     FROM game_attempts
     WHERE child_id = ? AND game_id = ?
     ORDER BY created_at DESC
     LIMIT 10`,
    [Number(childId), Number(gameId)]
  );

  return attempts.map((a) => ({
    id: a.id,
    score: a.score,
    maxScore: a.max_score,
    status: a.result_status,
    passed: a.is_correct,
    completedAt: a.completed_at
  }));
}

/**
 * Get a summary of all game attempts for a child across all games
 * (all levels — used for parent-facing history, not gameplay access).
 */
export async function getGameSummary(childId) {
  const summary = await query(
    `SELECT
       g.id, g.code, g.title,
       COUNT(ga.id) as total_attempts,
       SUM(CASE WHEN ga.is_correct = 1 THEN 1 ELSE 0 END) as correct_attempts,
       AVG(ga.score) as avg_score
     FROM games g
     LEFT JOIN game_attempts ga ON g.id = ga.game_id AND ga.child_id = ?
     WHERE g.is_active = 1
     GROUP BY g.id
     ORDER BY g.sort_order`,
    [Number(childId)]
  );

  return summary.map((s) => ({
    gameId: s.id,
    gameCode: s.code,
    gameTitle: s.title,
    totalAttempts: s.total_attempts || 0,
    correctAttempts: s.correct_attempts || 0,
    averageScore: Math.round(s.avg_score || 0)
  }));
}

/**
 * Get the child's progress through the 3 games of THEIR OWN current level
 * only (the games that are actually unlocked for them right now). Used by
 * the frontend to show a "2 of 3 games passed in your level" style bar.
 */
export async function getLevelProgress(childId) {
  const childRows = await query('SELECT id, name, age, age_group_code FROM children WHERE id = ?', [Number(childId)]);
  if (!childRows.length) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }
  const child = childRows[0];

  const levelGames = await query(
    'SELECT id, code, title FROM games WHERE is_active = 1 AND age_group_code = ? ORDER BY sort_order, id',
    [child.age_group_code]
  );

  if (!levelGames.length) {
    return {
      ageGroup: child.age_group_code,
      totalGames: 0,
      gamesPassed: 0,
      percentComplete: 0,
      levelComplete: false,
      games: []
    };
  }

  const gameIds = levelGames.map((g) => g.id);
  const placeholders = gameIds.map(() => '?').join(',');
  const bestAttempts = await query(
    `SELECT game_id, MAX(score) as best_score, MAX(is_correct) as ever_passed
     FROM game_attempts
     WHERE child_id = ? AND game_id IN (${placeholders})
     GROUP BY game_id`,
    [Number(childId), ...gameIds]
  );

  const progressMap = {};
  bestAttempts.forEach((row) => {
    progressMap[row.game_id] = { bestScore: row.best_score || 0, passed: !!row.ever_passed };
  });

  const games = levelGames.map((g) => ({
    gameId: g.id,
    code: g.code,
    title: g.title,
    bestScore: progressMap[g.id]?.bestScore || 0,
    passed: progressMap[g.id]?.passed || false
  }));

  const gamesPassed = games.filter((g) => g.passed).length;

  return {
    ageGroup: child.age_group_code,
    totalGames: levelGames.length,
    gamesPassed,
    percentComplete: Math.round((gamesPassed / levelGames.length) * 100),
    levelComplete: gamesPassed === levelGames.length,
    games
  };
}

// ============================================================================
// PRIVATE HELPER FUNCTIONS
// ============================================================================

function normalizeGame(row) {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    type: row.game_type,
    ageGroup: row.age_group_code,
    difficulty: row.difficulty
  };
}

/**
 * Strip server-only fields (prefixed with `_`) before a round is sent to the
 * client — e.g. the Shape Sorter's `_correctMap` answer key.
 */
function sanitizeRoundForClient(round) {
  const clean = {};
  Object.keys(round).forEach((key) => {
    if (!key.startsWith('_')) clean[key] = round[key];
  });
  return clean;
}

/**
 * Generate content for a specific round of a game.
 * Each game type has different content structure.
 */
function generateGameRound(config, roundNumber, attemptId = 0) {
  // Deterministic per-attempt seeding: same attemptId+round always reproduces
  // the same content (needed so submitGameAnswer can re-derive and validate
  // it), but a NEW attemptId (i.e. every time the child plays again) gives
  // different content instead of always showing the same round 1, round 2, etc.
  const seed = config.code + ':' + roundNumber + ':' + attemptId;
  const hash = simpleHash(seed);

  switch (config.code) {
    case 'fruit-matching':
      return generateFruitRound(config, hash);
    case 'color-matching':
      return generateColorRound(config, hash);
    case 'counting-game':
      return generateCountingRound(config, hash);
    case 'animal-matching':
      return generateAnimalRound(config, hash);
    case 'simple-math':
      return generateMathRound(config, hash);
    case 'memory-match':
    case 'memory-master':
      return generateMemoryRound(config, hash);
    case 'shape-sorter':
      return generateSortRound(config, hash);
    case 'pattern-sequence':
      return generateSequenceRound(config, hash, roundNumber);
    case 'number-order':
      return generateOrderRound(config, hash, roundNumber);
    default:
      throw new Error('Unknown game type');
  }
}

function generateFruitRound(config, hash) {
  const fruits = config.fruits;
  const idx = Math.abs(hash) % fruits.length;
  const target = fruits[idx];

  const others = seededShuffle(fruits.filter((_, i) => i !== idx), hash + 'distract').slice(0, 3);
  const choices = seededShuffle([target, ...others], hash + 'order');

  return {
    type: 'matching',
    target: { emoji: target.emoji, name: target.name },
    choices: choices.map((f) => ({ id: f.id, emoji: f.emoji, name: f.name })),
    correctAnswer: target.id,
    instruction: `Find the fruit that matches ${target.emoji}`
  };
}

function generateColorRound(config, hash) {
  const colors = config.colors;
  const idx = Math.abs(hash) % colors.length;
  const target = colors[idx];

  const others = seededShuffle(colors.filter((_, i) => i !== idx), hash + 'distract').slice(0, 3);
  const choices = seededShuffle([target, ...others], hash + 'order');

  return {
    type: 'matching',
    target: { hex: target.hex, name: target.name },
    choices: choices.map((c) => ({ id: c.id, hex: c.hex, name: c.name })),
    correctAnswer: target.id,
    instruction: `Tap the color that matches this one`
  };
}

function generateCountingRound(config, hash) {
  const count = (Math.abs(hash) % (config.maxCount - config.minCount + 1)) + config.minCount;
  const objectEmoji = config.objects[Math.abs(simpleHash(hash + 'obj')) % config.objects.length];

  const choices = [count];
  let attempt = 0;
  while (choices.length < 4) {
    const c = Math.abs(simpleHash(hash + 'choice' + attempt)) % (config.maxCount + 1);
    if (!choices.includes(c)) choices.push(c);
    attempt++;
  }
  const shuffledChoices = seededShuffle(choices, hash + 'choiceorder');

  return {
    type: 'counting',
    count,
    object: objectEmoji,
    objects: Array(count).fill(objectEmoji),
    choices: shuffledChoices,
    correctAnswer: count,
    instruction: `Count the items. How many are there?`
  };
}

function generateAnimalRound(config, hash) {
  const animals = config.animals;
  const idx = Math.abs(hash) % animals.length;
  const target = animals[idx];

  const others = seededShuffle(animals.filter((_, i) => i !== idx), hash + 'distract').slice(0, 3);
  const choices = seededShuffle([target, ...others], hash + 'order');

  return {
    type: 'matching',
    target: { emoji: target.emoji, name: target.name },
    choices: choices.map((a) => ({ id: a.id, emoji: a.emoji, name: a.name })),
    correctAnswer: target.id,
    instruction: `Find the animal that matches ${target.emoji}`
  };
}

function generateMathRound(config, hash) {
  const num1 = (Math.abs(hash) % config.maxNum) + config.minNum;
  const num2 = (Math.abs(simpleHash(hash + 'op2')) % config.maxNum) + config.minNum;
  const op = config.operations[Math.abs(simpleHash(hash + 'op')) % config.operations.length];

  let answer;
  let operation;
  if (op === 'add') {
    answer = num1 + num2;
    operation = `${num1} + ${num2}`;
  } else {
    answer = Math.max(config.minNum, num1 - num2);
    operation = `${num1} - ${num2}`;
  }

  const choices = [answer];
  let attempt = 0;
  while (choices.length < 4) {
    const c = (Math.abs(simpleHash(hash + 'mchoice' + attempt)) % (config.maxNum * 2)) + config.minNum;
    if (!choices.includes(c) && Math.abs(c - answer) > 1) choices.push(c);
    attempt++;
  }
  const shuffledChoices = seededShuffle(choices, hash + 'mchoiceorder');

  return {
    type: 'math',
    operation,
    num1,
    num2,
    operator: op,
    choices: shuffledChoices,
    correctAnswer: answer,
    instruction: `What is the answer?`
  };
}

/**
 * Memory Match / Memory Master: build a full board of face-down cards.
 * `pairMode: 'identical'` shows the same symbol on both cards of a pair.
 * `pairMode: 'digit-word'` shows a digit emoji on one card and its word on
 * the other, so the child matches representations rather than icons.
 * The whole board is generated up-front (single round) — the child plays
 * it out entirely in the browser and reports moves/matches once done.
 */
function generateMemoryRound(config, hash) {
  const pool = seededShuffle(config.items, hash + 'pool');
  const chosen = pool.slice(0, config.pairs);

  const cardsRaw = [];
  chosen.forEach((item, i) => {
    if (config.pairMode === 'digit-word') {
      cardsRaw.push({ cardId: `a${i}`, matchId: item.id, display: item.digit, kind: 'digit' });
      cardsRaw.push({ cardId: `b${i}`, matchId: item.id, display: item.word, kind: 'word' });
    } else {
      cardsRaw.push({ cardId: `a${i}`, matchId: item.id, display: item.symbol, kind: 'emoji' });
      cardsRaw.push({ cardId: `b${i}`, matchId: item.id, display: item.symbol, kind: 'emoji' });
    }
  });

  const cards = seededShuffle(cardsRaw, hash + 'layout');

  return {
    type: 'memory',
    pairsCount: config.pairs,
    cards: cards.map((c) => ({ id: c.cardId, matchId: c.matchId, display: c.display, kind: c.kind })),
    instruction: `Flip the cards and find all ${config.pairs} matching pairs!`,
    correctAnswer: config.pairs
  };
}

/**
 * Shape Sorter: one item per bin, every round — tap an item then tap the
 * bin it belongs in. `_correctMap` is stripped before the round reaches the
 * client (see sanitizeRoundForClient) and is only used to grade the answer.
 */
function generateSortRound(config, hash) {
  const bins = config.bins;
  const chosenItems = bins.map((bin, i) => {
    const optionsForBin = config.items.filter((item) => item.binId === bin.id);
    return optionsForBin[Math.abs(simpleHash(hash + 'pick' + i)) % optionsForBin.length];
  });

  const itemsShuffled = seededShuffle(chosenItems, hash + 'itemorder');
  const binsShuffled = seededShuffle(bins, hash + 'binorder');
  const correctMap = {};
  chosenItems.forEach((item) => {
    correctMap[item.id] = item.binId;
  });

  return {
    type: 'sort',
    items: itemsShuffled.map((i) => ({ id: i.id, emoji: i.emoji, label: i.label })),
    bins: binsShuffled.map((b) => ({ id: b.id, emoji: b.emoji, label: b.label })),
    instruction: 'Tap an item, then tap the group it belongs in!',
    _correctMap: correctMap
  };
}

/**
 * Pattern Repeat (Simon Says): sequence length grows with roundNumber, up
 * to config.maxLength. The sequence is sent to the client so it can be
 * animated/played back — the child then taps it back in the same order.
 */
function generateSequenceRound(config, hash, roundNumber) {
  const length = Math.min(config.maxLength, config.startLength + (roundNumber - 1));
  const sequence = [];
  for (let i = 0; i < length; i++) {
    const idx = Math.abs(simpleHash(hash + 'seq' + i)) % config.buttons.length;
    sequence.push(config.buttons[idx].id);
  }

  return {
    type: 'sequence',
    buttons: config.buttons,
    sequence,
    length,
    instruction: 'Watch the pattern light up, then tap it back in the same order!'
  };
}

/**
 * Number Order: a scrambled set of numbers; the child taps them from
 * smallest to largest. The range widens slightly each round.
 */
function generateOrderRound(config, hash, roundNumber) {
  const rangeMax = config.baseMax + (roundNumber - 1) * config.rangeGrowth;
  const numbersSet = new Set();
  let attempt = 0;
  while (numbersSet.size < config.itemCount) {
    const n = (Math.abs(simpleHash(hash + 'n' + attempt)) % rangeMax) + 1;
    numbersSet.add(n);
    attempt++;
  }

  const shuffledNumbers = seededShuffle([...numbersSet], hash + 'orderShuffle');

  return {
    type: 'order',
    numbers: shuffledNumbers.map((n, idx) => ({ id: `n${idx}`, value: n })),
    instruction: 'Tap the numbers from smallest to largest!'
  };
}

/**
 * Grade a submitted answer against the deterministic expected round.
 * Returns { isCorrect, roundScore, feedback, correctAnswer }.
 * `roundScore` is this round's contribution towards the 100-point total —
 * simple MCQ-style games award all-or-nothing; the newer interactive games
 * (sort/sequence/order) award partial credit for partially-correct work.
 */
function evaluateRound(config, expectedRound, userAnswer) {
  const pointsPerRound = Math.round(GAME_MAX_SCORE / config.rounds);

  switch (expectedRound.type) {
    case 'matching':
    case 'counting':
    case 'math': {
      const isCorrect = String(userAnswer).trim().toLowerCase() === String(expectedRound.correctAnswer).trim().toLowerCase();
      return {
        isCorrect,
        roundScore: isCorrect ? pointsPerRound : 0,
        feedback: isCorrect ? '✓ Correct! Great job!' : '✗ Not quite right.',
        correctAnswer: expectedRound.correctAnswer
      };
    }

    case 'memory': {
      const matchedPairs = Number((userAnswer && userAnswer.matchedPairs) || 0);
      const moves = Number((userAnswer && userAnswer.moves) || 0);
      const pairsCount = expectedRound.pairsCount;
      const isCorrect = matchedPairs >= pairsCount;

      let roundScore = 0;
      if (isCorrect) {
        const par = pairsCount * 2; // a perfect game needs exactly this many flips
        if (moves <= par) roundScore = 100;
        else if (moves <= par * 1.5) roundScore = 85;
        else if (moves <= par * 2.5) roundScore = 70;
        else roundScore = 60;
      }

      return {
        isCorrect,
        roundScore,
        feedback: isCorrect
          ? `✓ You found all ${pairsCount} pairs in ${moves} moves!`
          : '✗ Keep flipping — find every pair to finish.',
        correctAnswer: null
      };
    }

    case 'sort': {
      const correctMap = expectedRound._correctMap;
      const itemIds = Object.keys(correctMap);
      let correctCount = 0;
      itemIds.forEach((itemId) => {
        if (userAnswer && userAnswer[itemId] === correctMap[itemId]) correctCount++;
      });
      const isCorrect = correctCount === itemIds.length;
      const roundScore = Math.round(pointsPerRound * (correctCount / itemIds.length));

      return {
        isCorrect,
        roundScore,
        feedback: isCorrect ? '✓ Perfect sorting!' : `You placed ${correctCount} of ${itemIds.length} correctly.`,
        correctAnswer: correctMap
      };
    }

    case 'sequence': {
      const expected = expectedRound.sequence;
      const given = Array.isArray(userAnswer) ? userAnswer : [];
      let prefix = 0;
      while (prefix < expected.length && given[prefix] === expected[prefix]) prefix++;
      const isCorrect = prefix === expected.length && given.length === expected.length;
      const roundScore = Math.round(pointsPerRound * (prefix / expected.length));

      return {
        isCorrect,
        roundScore,
        feedback: isCorrect ? '✓ Perfect memory!' : `You remembered ${prefix} of ${expected.length} correctly.`,
        correctAnswer: expected
      };
    }

    case 'order': {
      const sortedExpected = expectedRound.numbers.map((n) => n.value).slice().sort((a, b) => a - b);
      const given = Array.isArray(userAnswer) ? userAnswer.map(Number) : [];
      let prefix = 0;
      while (prefix < sortedExpected.length && given[prefix] === sortedExpected[prefix]) prefix++;
      const isCorrect = prefix === sortedExpected.length && given.length === sortedExpected.length;
      const roundScore = Math.round(pointsPerRound * (prefix / sortedExpected.length));

      return {
        isCorrect,
        roundScore,
        feedback: isCorrect ? '✓ Perfectly ordered!' : `${prefix} of ${sortedExpected.length} placed correctly.`,
        correctAnswer: sortedExpected
      };
    }

    default:
      throw new Error('Unknown game type for evaluation');
  }
}

/**
 * Deterministic Fisher-Yates shuffle, seeded from a string. Using this
 * (instead of Math.random) everywhere means the exact same round can be
 * regenerated later to validate an answer.
 */
function seededShuffle(array, seedStr) {
  const arr = [...array];
  let seed = simpleHash(seedStr);
  for (let i = arr.length - 1; i > 0; i--) {
    seed = simpleHash(seed + '_' + i);
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Simple deterministic hash function for seeding.
 */
function simpleHash(str) {
  let hash = 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    const char = s.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}
