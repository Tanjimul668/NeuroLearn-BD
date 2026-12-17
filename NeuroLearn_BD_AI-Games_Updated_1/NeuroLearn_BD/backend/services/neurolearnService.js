import fallbackStore from '../data/fallbackStore.js';
import { hashPassword, verifyPassword, createToken } from '../utils/security.js';
import { query } from '../config/db.js';
import { STAR_MILESTONES, COIN_SHOP_ITEMS } from '../data/rewardsCatalog.js';
import { STAR_PER_STICKER, FREE_STICKER_POOL, PREMIUM_STICKERS } from '../data/stickersCatalog.js';
import { generateQuiz } from './aiFeatureService.js';
import { getFreshQuizImage } from './aiImageService.js';
import { updateChildPoints } from './aiGamificationService.js';
import {
  getFeedbackMessage,
  getResultMessage,
  getAdaptiveRecommendation,
  getRewardBundle,
  getNextDifficulty,
  shouldCreateLearningSupportWarning,
  getLearningSupportWarning
} from '../utils/adaptiveLearning.js';


 
const runtimeStore = {
  sessions: [],
  answers: []
};

let nextIds = {
  session: 1,
  answer: 1
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeNameFromEmail(email) {
  const localPart = email.split('@')[0] || 'User';
  return localPart
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

const MIN_CHILD_AGE = 2;
const MAX_CHILD_AGE = 8;

function getAgeGroup(age) {
  if (age <= 3) return '2-3';
  if (age <= 5) return '3-5';
  return '5-8';
}

// Fisher-Yates shuffle. Used so the correct option isn't always rendered in the
// same position (previously the seeded/bank content always listed the correct
// answer first, so every question in a category showed the correct answer as
// the same option every time).
function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Turns a question's own prompt text into a specific, per-question image subject, instead
// of just handing the AI image service the bare category name for every question. Strips
// common question phrasing ("what", "which one is", "choose the correct", etc.) and keeps
// whatever's left (the actual thing being asked about - "a banana", "a national symbol of
// Bangladesh"), combined with the category name for extra context. Falls back to the plain
// category name if nothing meaningful is left after stripping.
const IMAGE_SUBJECT_STOPWORDS = /\b(what|which one|which|who|whom|whose|how many|how|choose the correct|choose|select|pick|correct answer|correct|is a|is an|is|are|one is|one|of the|the|a|an)\b/gi;

function deriveImageSubject(promptText, categoryThemeName) {
  const cleaned = String(promptText || '')
    .replace(/[?.!]/g, ' ')
    .replace(IMAGE_SUBJECT_STOPWORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 3) {
    return categoryThemeName ? `${categoryThemeName}: ${cleaned}` : cleaned;
  }
  return categoryThemeName || 'General Knowledge';
}

function getQuestionBank(ageGroup) {
  // Prefer larger quiz banks shipped in the fallback store when available
  try {
    if (fallbackStore.quizBanks && fallbackStore.quizBanks[ageGroup]) {
      return clone(fallbackStore.quizBanks[ageGroup]);
    }
  } catch (e) {
    // ignore and fall back to the small built-in map
  }

  const questionMap = {
    '2-3': [
      { id: 1, type: 'image', prompt: 'এই ছবিটা কী?', options: ['cat', 'dog', 'ball', 'car'], correctAnswer: 'cat' },
      { id: 2, type: 'image', prompt: 'এই ছবিটা কী?', options: ['fish', 'dog', 'apple', 'house'], correctAnswer: 'dog' },
      { id: 3, type: 'image', prompt: 'এই ছবিটা কী?', options: ['banana', 'car', 'apple', 'duck'], correctAnswer: 'apple' }
    ],
    '3-5': [
      { id: 1, type: 'options', prompt: 'Which one is a Bangla alphabet?', options: ['আ', 'A', '1', '9'], correctAnswer: 'আ' },
      { id: 2, type: 'options', prompt: 'Which activity helps with rhythm and memory?', options: ['Bangla Rhymes', 'Sleeping', 'Jumping only', 'Watching ads'], correctAnswer: 'Bangla Rhymes' },
      { id: 3, type: 'options', prompt: 'Which one is a national symbol of Bangladesh?', options: ['Shapla', 'Rose', 'Tulip', 'Sunflower'], correctAnswer: 'Shapla' }
    ],
    '5-8': [
      { id: 1, type: 'options', prompt: 'Choose the correct Bangla letter for a child who can recognize alphabets.', options: ['আ', 'A', 'X', '7'], correctAnswer: 'আ' },
      { id: 2, type: 'options', prompt: 'What helps a child understand a short story?', options: ['Listening and answering', 'Only sleeping', 'Only jumping', 'Only drawing'], correctAnswer: 'Listening and answering' },
      { id: 3, type: 'options', prompt: 'Which one is a healthy learning habit?', options: ['Practice every day', 'Skip all activities', 'Never listen', 'Ignore questions'], correctAnswer: 'Practice every day' }
    ]
  };

  return clone(questionMap[ageGroup] || questionMap['3-5']);
}

function calculateAgeFromDateOfBirth(dateOfBirth) {
  if (!dateOfBirth) return 5;

  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) return 5;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return Math.max(1, age);
}

function normalizeChildRecord(row) {
  if (!row) return null;
  const age = Number(row.age);
  return {
    id: row.id,
    parent_id: row.parent_id,
    parentId: row.parent_id,
    name: row.name,
    age,
    ageGroup: row.age_group_code,
    age_group_code: row.age_group_code,
    dateOfBirth: row.date_of_birth,
    date_of_birth: row.date_of_birth,
    gender: row.gender || '',
    preferredLanguage: row.preferred_language,
    preferred_language: row.preferred_language,
    learningInterests: row.learning_interests || '',
    learning_interests: row.learning_interests || '',
    currentLevelId: row.current_level_id,
    current_level_id: row.current_level_id,
    currentLevelLabel: row.level_label || row.age_group_code,
    totalStars: row.total_stars ?? 0,
    total_stars: row.total_stars ?? 0,
    totalCoins: row.total_coins ?? 0,
    points: row.points ?? 0,
    rankPosition: row.rank_position ?? 1,
    total_coins: row.total_coins ?? 0,
    learningStreak: row.learning_streak ?? 0,
    learning_streak: row.learning_streak ?? 0,
    completedLessons: row.completed_lessons ?? 0,
    completed_lessons: row.completed_lessons ?? 0
  };
}

const CHILD_SELECT_WITH_LEVEL = `
  SELECT children.*, learning_levels.label AS level_label
  FROM children
  LEFT JOIN learning_levels ON learning_levels.id = children.current_level_id
`;

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, password_salt, ...safeUser } = user;
  return safeUser;
}

// ---------------------------------------------------------------------------
// Auth: users are read from / written to the real `users` table in MySQL.
// ---------------------------------------------------------------------------

export async function registerParent({ name, email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    const error = new Error('Name, email and password are required.');
    error.status = 400;
    throw error;
  }

  const existing = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    const error = new Error('Email already registered.');
    error.status = 409;
    throw error;
  }

  const { salt, hash } = hashPassword(password);
  const insertResult = await query(
    'INSERT INTO users (name, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?)',
    [String(name || makeNameFromEmail(normalizedEmail)), normalizedEmail, hash, salt, 'Parent']
  );

  const userRows = await query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [insertResult.insertId]);
  const user = userRows[0];

  const token = createToken({ id: user.id, role: user.role, email: user.email, name: user.name });
  return { token, user };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rows = await query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
  const user = rows[0];

  if (!user) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  const matchesPassword = verifyPassword(password, user.password_salt, user.password_hash);
  if (!matchesPassword) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  const token = createToken({ id: user.id, role: user.role, email: user.email, name: user.name });
  return { token, user: sanitizeUser(user) };
}

export async function getCurrentUserProfile(userId) {
  const rows = await query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [Number(userId)]);
  return rows[0] || null;
}

export const getCurrentUser = getCurrentUserProfile;

export async function listUsers() {
  return query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
}

// ---------------------------------------------------------------------------
// Children: persisted in the real `children` table (previously in-memory only,
// which is why a child created after logging back in used to "disappear" and
// learning sessions could not find the child in the database).
// ---------------------------------------------------------------------------

export async function createChildProfile(parentIdOrPayload, payload) {
  const input = typeof parentIdOrPayload === 'object' && parentIdOrPayload !== null && !Array.isArray(parentIdOrPayload)
    ? parentIdOrPayload
    : { parentId: parentIdOrPayload, ...payload };

  const parentId = Number(input.parentId ?? input.parent_id ?? 0);
  const dateOfBirth = input.dateOfBirth ?? input.date_of_birth ?? null;
  const age = Number(input.age ?? calculateAgeFromDateOfBirth(dateOfBirth));
  const ageGroupCode = getAgeGroup(age);
  const name = String(input.name || 'Learner').trim();
  const gender = input.gender || null;
  const preferredLanguage = input.preferredLanguage ?? input.preferred_language ?? 'English';
  const learningInterests = input.learningInterests ?? input.learning_interests ?? '';

  if (!parentId) {
    const error = new Error('A valid parent account is required to create a child profile.');
    error.status = 400;
    throw error;
  }
  if (!name) {
    const error = new Error('Child name is required.');
    error.status = 400;
    throw error;
  }
  if (!dateOfBirth) {
    const error = new Error('Date of birth is required.');
    error.status = 400;
    throw error;
  }
  if (!Number.isFinite(age) || age < MIN_CHILD_AGE || age > MAX_CHILD_AGE) {
    const error = new Error(`Please give a valid age according to the right age group. NeuroLearn BD is designed for children aged ${MIN_CHILD_AGE}-${MAX_CHILD_AGE} years old.`);
    error.status = 400;
    throw error;
  }

  const levelRows = await query('SELECT id FROM learning_levels WHERE code = ?', [ageGroupCode]);
  const currentLevelId = levelRows[0] ? levelRows[0].id : null;

  const insertResult = await query(
    `INSERT INTO children
      (parent_id, name, date_of_birth, age, age_group_code, gender, preferred_language, learning_interests, current_level_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [parentId, name, dateOfBirth, age, ageGroupCode, gender, preferredLanguage, learningInterests, currentLevelId]
  );

  const rows = await query(`${CHILD_SELECT_WITH_LEVEL} WHERE children.id = ?`, [insertResult.insertId]);
  return normalizeChildRecord(rows[0]);
}

export async function listChildrenForParent(parentId) {
  const rows = await query(
    `${CHILD_SELECT_WITH_LEVEL} WHERE children.parent_id = ? ORDER BY children.created_at DESC`,
    [Number(parentId)]
  );
  return rows.map(normalizeChildRecord);
}

export const listChildren = listChildrenForParent;

export async function getChildProfile(childId) {
  const rows = await query(`${CHILD_SELECT_WITH_LEVEL} WHERE children.id = ?`, [Number(childId)]);
  return rows[0] ? normalizeChildRecord(rows[0]) : null;
}

// ---------------------------------------------------------------------------
// Categories / learning levels: read from the real DB tables so the ids shown
// in the frontend dropdowns always match the ids used to start a session
// (previously the dropdown used a hard-coded fake list unrelated to the DB).
// ---------------------------------------------------------------------------

export async function listCategories() {
  return query(
    'SELECT id, code, name, description, icon, age_group_code, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order, id'
  );
}

export async function listLearningLevels() {
  return query('SELECT id, code, label, min_age, max_age, description, sort_order FROM learning_levels ORDER BY sort_order, id');
}

export async function listCategoriesWithCounts() {
  const rows = await query(
    `SELECT c.*, COUNT(q.id) AS question_count
     FROM categories c
     LEFT JOIN questions q ON q.category_id = c.id AND q.is_active = 1
     GROUP BY c.id
     ORDER BY c.sort_order, c.id`
  );
  // AdminDashboardPage reads camelCase fields (ageGroup, questionCount, isActive).
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    icon: row.icon,
    ageGroup: row.age_group_code,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
    questionCount: Number(row.question_count || 0)
  }));
}

// ---------------------------------------------------------------------------
// Learning sessions / answers
// ---------------------------------------------------------------------------

export async function startLearningSession(childId, payload = {}) {
  const childRow = await query('SELECT * FROM children WHERE id = ?', [Number(childId)]);
  if (!childRow || childRow.length === 0) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const child = childRow[0];
  const totalQuestions = Number(payload.totalQuestions || 5);
  const requestedCategoryId = Number(payload.categoryId || payload.category_id || 0) || null;
  let categoryId = requestedCategoryId;
  let categoryRow = null;

  if (categoryId) {
    const rows = await query('SELECT id, code, name, age_group_code FROM categories WHERE id = ?', [categoryId]);
    categoryRow = rows && rows[0] ? rows[0] : null;
    if (!categoryRow) {
      // Requested category no longer exists — fall back to one matching the child's own age group.
      const fallbackCat = await query('SELECT id, code, name, age_group_code FROM categories WHERE age_group_code = ? LIMIT 1', [child.age_group_code]);
      categoryRow = fallbackCat && fallbackCat[0] ? fallbackCat[0] : null;
      categoryId = categoryRow ? categoryRow.id : null;
    }
  }

  // IMPORTANT: the question's difficulty/level must match the *selected category's* own
  // age group, not the child's age. A parent can intentionally pick any category for a
  // child, and each category's questions were written for a specific age group — using the
  // child's age here caused mismatched, wrong-level questions (and missing pictures) to show
  // up whenever a category's age group differed from the child's.
  const effectiveAgeGroup = (categoryRow && categoryRow.age_group_code) || child.age_group_code;
  const levelRow = await query('SELECT id, code FROM learning_levels WHERE code = ?', [effectiveAgeGroup]);
  const levelId = levelRow && levelRow[0] ? levelRow[0].id : null;

  const params = [];
  let where = 'WHERE q.is_active = 1';
  if (categoryId) {
    where += ' AND q.category_id = ?';
    params.push(categoryId);
  }
  if (levelId) {
    where += ' AND q.level_id = ?';
    params.push(levelId);
  }

  // Pick questions the child hasn't already answered for this category yet, cycling through
  // the whole pool before any repeats happen. Once every question in the pool has been seen,
  // the pool "resets" and repeats are allowed again (e.g. with 15 questions per category and
  // 5 per session, a child sees all 15 across 3 sessions before session 4 starts repeating).
  const allActiveIdsRows = await query(`SELECT q.id FROM questions q ${where}`, params);
  const allActiveIds = allActiveIdsRows.map((r) => r.id);

  let selectableIds = allActiveIds;
  if (allActiveIds.length > 0) {
    const placeholders = allActiveIds.map(() => '?').join(',');
    const seenRows = await query(
      `SELECT DISTINCT a.question_id FROM answers a
       JOIN learning_sessions ls ON ls.id = a.session_id
       WHERE ls.child_id = ? AND a.question_id IN (${placeholders})`,
      [child.id, ...allActiveIds]
    ).catch(() => []);
    const seenIds = new Set(seenRows.map((r) => r.question_id));
    const unseenIds = allActiveIds.filter((id) => !seenIds.has(id));
    // If there aren't enough unseen questions left to fill a session, the pool has been
    // exhausted — reset and allow the full pool again (this is the intended "4th session
    // repeats the 1st session's questions" behavior with a 15-question, 5-per-session pool).
    selectableIds = unseenIds.length >= totalQuestions ? unseenIds : allActiveIds;
  }

  let questionRows = [];
  if (selectableIds.length > 0) {
    const placeholders = selectableIds.map(() => '?').join(',');
    questionRows = await query(
      `SELECT q.id, q.question_text, q.question_image, q.question_audio, q.explanation, q.difficulty, q.language
       FROM questions q WHERE q.id IN (${placeholders}) ORDER BY RAND() LIMIT ${totalQuestions}`,
      selectableIds
    );
  }

  const startedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  let sessionId = null;
  try {
    const insertSession = await query(
      'INSERT INTO learning_sessions (child_id, category_id, level_id, total_questions, started_at, status) VALUES (?, ?, ?, ?, ?, ?)',
      [child.id, categoryId ?? null, levelId ?? null, totalQuestions, startedAt, 'In Progress']
    );
    sessionId = insertSession.insertId;
  } catch (dbErr) {
    console.error('DB insert failed, falling back to runtimeStore session:', dbErr.message || dbErr);
    const runtimeSession = {
      id: nextIds.session++,
      child_id: child.id,
      category_id: categoryId ?? null,
      level_id: levelId ?? null,
      total_questions: totalQuestions,
      correct_answers: 0,
      wrong_answers: 0,
      score_percent: 0,
      status: 'In Progress',
      started_at: startedAt,
      completed_at: null,
      updated_at: startedAt
    };
    runtimeStore.sessions.push(runtimeSession);
    sessionId = runtimeSession.id;
  }

  // Build the question list. If the DB doesn't have enough active questions for this
  // category/level yet, top it up from the bundled, age-appropriate question bank
  // (this is what supplies the picture-based questions for the 2-3 age group).
  let questions = [];
  if (questionRows && questionRows.length > 0) {
    for (const q of questionRows) {
      const opts = await query('SELECT id, option_text, is_correct FROM question_options WHERE question_id = ? ORDER BY sort_order', [q.id]);
      questions.push({
        id: q.id,
        type: 'options',
        prompt: q.question_text,
        explanation: q.explanation,
        imageUrl: q.question_image,
        options: opts.map((o) => ({ id: o.id, text: o.option_text }))
      });
    }
  }

  if (questions.length < totalQuestions) {
    const bank = getQuestionBank(effectiveAgeGroup);
    const needed = totalQuestions - questions.length;
    const picks = pickThemedBankQuestions(bank, categoryRow ? categoryRow.code : null, needed);
    let optIdCounter = 900000 + Math.floor(Math.random() * 100000);
    for (const q of picks) {
      const opts = (q.options || []).map((o) => ({ id: optIdCounter++, option_text: String(o) }));
      questions.push({
        id: `bank-${q.id}-${Date.now()}-${optIdCounter}`,
        type: q.type || 'options',
        prompt: q.prompt || '',
        imageUrl: q.imageUrl || null,
        options: opts.map((o) => ({ id: o.id, text: o.option_text })),
        correctAnswer: q.correctAnswer || null
      });
    }
  }

  // Attach the exact question set to an in-memory runtime session so answers can be
  // validated consistently, whether questions came from the DB or the bundled bank.
  // AI-first mode: generate the learning questions locally with Ollama when requested.
   if (payload.ai === true || payload.mode === 'ai') {
    const generated = await generateQuiz({ categoryName: categoryRow?.name || 'General Knowledge', ageGroup: effectiveAgeGroup, count: totalQuestions });
    questions = generated.map((q, index) => ({
      id: `ai-${Date.now()}-${index}`, type: 'ai', prompt: q.prompt, explanation: q.explanation || null,
      imageUrl: null,
      options: q.options.map((text, optionIndex) => ({ id: `ai-opt-${Date.now()}-${index}-${optionIndex}`, text })), correctAnswer: q.correctAnswer
    }));
  }

  // Give every question in this session a freshly generated, subject-relevant picture -
  // instead of the old fixed local pool (which only covered a few categories and always
  // returned the exact same handful of pictures) or a blank "?" for categories that had
  // none. A picture-identification question ("এই ছবিটা কী?") gets a picture of the SPECIFIC
  // correct item (e.g. an actual apple, a cat) since the picture itself IS the question.
  //
  // IMPORTANT FIX: every other question type used to be given just the bare category name
  // (e.g. "Shapes") as its subject - identical for every question in that category. As long
  // as the AI image call actually succeeds, a random seed still makes each picture different.
  // But whenever the AI image host is slow/unreachable and the code falls back to the small
  // local image pool (getQuizImageUrl), that fallback is a plain deterministic hash with no
  // randomness - so an identical subject text for every question in a category hashed to the
  // exact same local picture every time. That's what "সব same pic" was: the AI calls were
  // failing, so every single question in a category kept landing on the same fallback image.
  // Deriving a per-question subject from the question's own text (below) fixes this at the
  // root: even the deterministic fallback path now varies picture-to-picture, AND the AI path
  // produces pictures that actually match what's being asked (a banana question gets a
  // banana, not a generic "shapes" cartoon) rather than just the category name.
const categoryThemeName =
  categoryRow
    ? (categoryRow.name || categoryRow.code)
    : 'General Knowledge';

const categoryFolder =
  categoryRow
    ? categoryRow.code
    : 'general';

/*
 * Attach a real Wikimedia Commons image to every question.
 *
 * IMPORTANT:
 * - No Pollinations
 * - No paid image API
 * - No AI image generation
 * - No old local random-image fallback
 *
 * If Wikimedia cannot find a suitable image,
 * imageUrl becomes null.
 */
await Promise.all(
  questions.map(async (q) => {
    const subject =
      q.type === 'image' && q.correctAnswer
        ? q.correctAnswer
        : deriveImageSubject(
            q.prompt,
            categoryThemeName
          );

    try {
      q.imageUrl =
        await getFreshQuizImage({
          subject,
          ageGroup: effectiveAgeGroup,
          categoryCode: categoryFolder
        });
    } catch (error) {
      console.error(
        `[neurolearnService] Image processing failed for "${subject}":`,
        error?.message || error
      );

      q.imageUrl = null;
    }
  })
);

  const normalizedQuestions = questions.map((q) => ({
    id: q.id,
    questionText: q.prompt || '',
    explanation: q.explanation || null,
    imageUrl: q.imageUrl || null,
    // Shuffle so the correct answer doesn't always land in the same option slot
    // (e.g. always the first/"A" option for every question in a category).
    options: shuffleArray((q.options || []).map((o) => ({ id: o.id, optionText: o.text || String(o) }))),
    correctAnswer: q.correctAnswer || null
  }));

  const runtimeSess = {
    id: sessionId,
    child_id: child.id,
    category_id: categoryId ?? null,
    category_name: categoryRow ? (categoryRow.name || categoryRow.code) : null,
    level_id: levelId ?? null,
    total_questions: totalQuestions,
    correct_answers: 0,
    wrong_answers: 0,
    score_percent: 0,
    status: 'In Progress',
    started_at: startedAt,
    questions: normalizedQuestions
  };
  const existingIdx = runtimeStore.sessions.findIndex((s) => s.id === sessionId);
  if (existingIdx === -1) {
    runtimeStore.sessions.push(runtimeSess);
  } else {
    runtimeStore.sessions[existingIdx].questions = normalizedQuestions;
  }

  const sessionPayload = {
    id: sessionId,
    childId: child.id,
    categoryId: categoryId ?? null,
    categoryName: categoryRow ? (categoryRow.name || categoryRow.code) : null,
    levelId: levelId ?? null,
    levelLabel: null,
    totalQuestions
  };

  if (levelId) {
    try {
      const lvl = await query('SELECT id, label, code FROM learning_levels WHERE id = ?', [levelId]);
      if (lvl && lvl[0]) sessionPayload.levelLabel = lvl[0].label || lvl[0].code || null;
    } catch (e) {
      // non-fatal
    }
  }

  return { session: sessionPayload, ageGroup: effectiveAgeGroup, questions: normalizedQuestions };
}

// Keeps the `progress` table (per child, per category) up to date so the parent/child
// dashboards can show real "strong areas" / "needs practice" data. This table existed in
// the schema but nothing ever wrote to it before.
async function updateProgress(childId, categoryId, isCorrect) {
  if (!childId || !categoryId) return;
  try {
    const rows = await query('SELECT * FROM progress WHERE child_id = ? AND category_id = ?', [childId, categoryId]);
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

    if (rows.length) {
      const p = rows[0];
      const totalAttempted = p.total_attempted + 1;
      const correctAnswers = p.correct_answers + (isCorrect ? 1 : 0);
      const wrongAnswers = p.wrong_answers + (isCorrect ? 0 : 1);
      const averageScore = Math.round((correctAnswers / totalAttempted) * 100);
      const repeatedMistakes = isCorrect ? Math.max(0, p.repeated_mistakes - 1) : p.repeated_mistakes + 1;
      const masteryLevel = averageScore >= 80 ? 'Mastered' : averageScore >= 50 ? 'Practice' : 'Needs Help';

      await query(
        `UPDATE progress SET total_attempted = ?, correct_answers = ?, wrong_answers = ?, average_score = ?,
         mastery_level = ?, repeated_mistakes = ?, last_practiced_at = ?, updated_at = NOW() WHERE id = ?`,
        [totalAttempted, correctAnswers, wrongAnswers, averageScore, masteryLevel, repeatedMistakes, now, p.id]
      );
    } else {
      const correctAnswers = isCorrect ? 1 : 0;
      const wrongAnswers = isCorrect ? 0 : 1;
      const averageScore = correctAnswers ? 100 : 0;
      const masteryLevel = averageScore >= 80 ? 'Mastered' : averageScore >= 50 ? 'Practice' : 'Needs Help';

      await query(
        `INSERT INTO progress (child_id, category_id, total_attempted, correct_answers, wrong_answers, average_score, mastery_level, repeated_mistakes, last_practiced_at)
         VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?)`,
        [childId, categoryId, correctAnswers, wrongAnswers, averageScore, masteryLevel, isCorrect ? 0 : 1, now]
      );
    }
  } catch (e) {
    console.error('Could not update progress:', e.message || e);
  }
}

function pickThemedBankQuestions(bank, categoryCode, count) {
  // Best-effort: the bundled picture bank is one generic set per age group, not authored
  // per-category. Where an item's correct answer clearly matches the selected category's
  // theme (e.g. "apple"/"banana" for the Fruits category), prefer those first so different
  // categories don't all show the exact same set of pictures when possible.
  const THEME_KEYWORDS = {
    fruits: ['apple', 'banana'],
    animals: ['cat', 'dog', 'fish', 'duck'],
    'body-parts': ['eyes', 'nose', 'hand']
  };
  const keywords = THEME_KEYWORDS[categoryCode];
  if (!keywords) return bank.slice(0, count);

  const matched = bank.filter((q) => keywords.includes(String(q.correctAnswer).toLowerCase()));
  const rest = bank.filter((q) => !keywords.includes(String(q.correctAnswer).toLowerCase()));
  return [...matched, ...rest].slice(0, count);
}

// Creates a parent-facing alert when a child is struggling in the CURRENT session, so a
// parent looking at the dashboard knows exactly which subject needs attention instead of a
// generic, unattributed message.
//
// Three things this fixes vs the old version:
// 1. This was called again after every single wrong answer once the wrong-count crossed the
//    threshold, so one rough session (e.g. 3 wrong out of 5) inserted 2-3 duplicate rows -
//    all with the exact same generic text. `runtimeSess.parentAlertLogged` now makes sure at
//    most ONE alert is written per session.
// 2. The message now names the actual category, and severity scales with how rough the
//    session is (most wrong -> "high") instead of always being "medium".
// 3. The "already alerted" guard used to live ONLY in the volatile in-memory runtimeStore, so
//    a server restart (or any answer submission that didn't have a runtimeSess attached) lost
//    the guard entirely, letting one session insert an unbounded string of alerts with an
//    ever-growing wrong-count that could exceed the session's own total_questions (e.g.
//    "8 wrong out of 5"). The guard is now persisted on the session row itself
//    (learning_sessions.parent_alert_logged), and the displayed wrong-count is capped at the
//    session's total so the message can never claim more wrong answers than questions asked.
async function recordParentAlertIfNeeded({ childId, sessionId, wrongAnswers, totalQuestions, categoryName, runtimeSess }) {
  if (wrongAnswers < 2) return;

  // Fast path / fallback for pure runtime-mode sessions (no DB row to check against).
  if (runtimeSess && runtimeSess.parentAlertLogged) return;

  if (sessionId) {
    try {
      const flagRows = await query('SELECT parent_alert_logged FROM learning_sessions WHERE id = ?', [sessionId]);
      if (flagRows && flagRows[0] && Number(flagRows[0].parent_alert_logged) === 1) {
        if (runtimeSess) runtimeSess.parentAlertLogged = true;
        return; // already alerted for this session
      }
    } catch (e) {
      // If the flag can't be read (e.g. column missing on an un-migrated DB), fall through
      // rather than silently dropping a genuinely useful alert.
    }
  }

  const subject = categoryName || 'this learning area';
  const total = totalQuestions || 5;
  // Never show the parent an impossible count (more wrong answers than questions asked) -
  // cap what's displayed even if the underlying session tally ever drifts past its total.
  const displayedWrong = Math.min(wrongAnswers, total);
  const severity = displayedWrong >= Math.ceil(total * 0.6) ? 'high' : 'medium';
  const message = `Child is finding "${subject}" tricky (${displayedWrong} wrong out of ${total} so far). A little extra practice here would help.`;

  try {
    await query(
      'INSERT INTO parent_alerts (child_id, alert_type, severity, message) VALUES (?, ?, ?, ?)',
      [childId, 'needs_practice', severity, message]
    );
    if (sessionId) {
      await query('UPDATE learning_sessions SET parent_alert_logged = 1 WHERE id = ?', [sessionId]).catch(() => {});
    }
    if (runtimeSess) runtimeSess.parentAlertLogged = true;
  } catch (e) {
    // non-fatal: dashboard alerts are a nice-to-have, never block the quiz flow
  }
}

// Free stickers are never stored per-child - which sticker a milestone number maps to
// is always derived the same way, cycling back through the pool once every sticker has
// been used once (so a very active learner keeps earning stickers forever, just with
// repeats). This keeps the whole free-sticker system a pure function of total_stars,
// so it works identically whether the child's data lives in the real DB or the
// in-memory runtime fallback, with no schema changes and no chance of drifting out of
// sync with the star count.
function stickerForMilestone(milestoneNumber) {
  const pool = FREE_STICKER_POOL;
  const index = (milestoneNumber - 1) % pool.length;
  return pool[index];
}

// Given the child's star total before and after a session, returns the list of free
// stickers newly unlocked by THIS session (usually 0 or 1, but could be more than one
// if a single session's stars jump across more than one 10-star milestone).
function computeNewlyEarnedStickers(starsBefore, starsAfter) {
  const firstMilestone = Math.floor(starsBefore / STAR_PER_STICKER) + 1;
  const lastMilestone = Math.floor(starsAfter / STAR_PER_STICKER);
  const earned = [];
  for (let milestone = firstMilestone; milestone <= lastMilestone; milestone += 1) {
    earned.push({ ...stickerForMilestone(milestone), milestone, starsRequired: milestone * STAR_PER_STICKER });
  }
  return earned;
}

// Persists the session's stars/coins onto the child's running totals, records any
// newly-earned badges, and updates the day-based learning streak. None of this was
// ever written to the `children`/`child_badges` tables before, which is why every
// dashboard always showed Stars/Coins/Badges/Streak as 0 no matter how many sessions
// were completed.
//
// Also works out which free stickers (if any) this session's stars just unlocked, so
// the quiz-complete response can tell the frontend exactly what to show on the sticker
// reveal page right after the session.
async function applyRewardsToChild({ childId, sessionId, rewardBundle }) {
  if (!childId) return { stickersEarned: [] };
  try {
    const beforeRows = await query('SELECT total_stars FROM children WHERE id = ?', [childId]).catch(() => []);
    const starsBefore = beforeRows && beforeRows[0] ? Number(beforeRows[0].total_stars || 0) : 0;

    await query(
      'UPDATE children SET total_stars = total_stars + ?, total_coins = total_coins + ?, completed_lessons = completed_lessons + 1 WHERE id = ?',
      [rewardBundle.stars || 0, rewardBundle.coins || 0, childId]
    );

    const starsAfter = starsBefore + (rewardBundle.stars || 0);
    const stickersEarned = computeNewlyEarnedStickers(starsBefore, starsAfter);

    for (const code of rewardBundle.badgeCodes || []) {
      const badgeRows = await query('SELECT id FROM badges WHERE code = ?', [code]).catch(() => []);
      const badgeId = badgeRows && badgeRows[0] ? badgeRows[0].id : null;
      if (badgeId) {
        await query(
          'INSERT IGNORE INTO child_badges (child_id, badge_id, earned_at) VALUES (?, ?, NOW())',
          [childId, badgeId]
        ).catch(() => {});
      }
    }

    // Day-based streak: look at the most recent OTHER completed session's date.
    // Same day as today -> streak unchanged (already counted today).
    // Exactly one day earlier -> streak grows by 1.
    // Anything older (or no prior session) -> streak resets to 1.
    const lastRows = await query(
      `SELECT DATE(completed_at) AS last_date FROM learning_sessions
       WHERE child_id = ? AND status = 'Completed' AND id != ? AND completed_at IS NOT NULL
       ORDER BY completed_at DESC LIMIT 1`,
      [childId, sessionId]
    ).catch(() => []);

    const childRows = await query('SELECT learning_streak FROM children WHERE id = ?', [childId]).catch(() => []);
    const currentStreak = childRows && childRows[0] ? Number(childRows[0].learning_streak || 0) : 0;

    let newStreak = 1;
    if (lastRows && lastRows[0] && lastRows[0].last_date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const lastDate = new Date(lastRows[0].last_date);
      lastDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) newStreak = Math.max(currentStreak, 1);
      else if (diffDays === 1) newStreak = currentStreak + 1;
      else newStreak = 1;
    }

    await query('UPDATE children SET learning_streak = ? WHERE id = ?', [newStreak, childId]).catch(() => {});

    return { stickersEarned };
  } catch (e) {
    console.error('Could not apply rewards/streak to child:', e.message || e);
    return { stickersEarned: [] };
  }
}

export async function submitAnswer(sessionId, payload) {
  const runtimeSess = runtimeStore.sessions.find((s) => s.id === Number(sessionId) || s.id === sessionId);
  const sessionRows = await query('SELECT * FROM learning_sessions WHERE id = ?', [Number(sessionId)]).catch(() => null);
  const dbSession = sessionRows && sessionRows[0] ? sessionRows[0] : null;

  const session = dbSession || runtimeSess;
  if (!session) {
    const error = new Error('Session not found.');
    error.status = 404;
    throw error;
  }

  // Guard against a session receiving more answers than it was ever set up for (e.g. a flaky
  // connection retrying the request, a stale browser tab re-submitting after refresh/back-button,
  // or the session already being marked Completed). Without this, wrong_answers/correct_answers
  // can keep climbing past total_questions forever on the SAME session, which is what produced
  // impossible parent-dashboard messages like "8 wrong out of 5".
  const totalQuestions = (dbSession && dbSession.total_questions) || (runtimeSess && runtimeSess.total_questions) || 5;
  const priorCorrect = (dbSession && dbSession.correct_answers) || (runtimeSess && runtimeSess.correct_answers) || 0;
  const priorWrong = (dbSession && dbSession.wrong_answers) || (runtimeSess && runtimeSess.wrong_answers) || 0;
  const sessionStatus = (dbSession && dbSession.status) || (runtimeSess && runtimeSess.status);

  if (sessionStatus === 'Completed' || (priorCorrect + priorWrong) >= totalQuestions) {
    const error = new Error('This session has already recorded all of its answers.');
    error.status = 409;
    throw error;
  }

  const selectedOptionId = payload.selectedOptionId ?? payload.selected_option_id ?? payload.answer;
  if (selectedOptionId === undefined || selectedOptionId === null || selectedOptionId === '') {
    const error = new Error('No selected option provided.');
    error.status = 400;
    throw error;
  }

  const qId = payload.questionId ?? payload.question_id;
  const attachedQuestions = (runtimeSess && runtimeSess.questions) || [];
  const question = attachedQuestions.find((qq) => String(qq.id) === String(qId));

  let isCorrect = false;
  let correctAnswerText = null;

  if (question) {
    const selectedOpt = (question.options || []).find((o) => String(o.id) === String(selectedOptionId));
    if (question.correctAnswer != null) {
      // Bank-sourced question: compare selected option text against the known correct answer text.
      correctAnswerText = question.correctAnswer;
      isCorrect = selectedOpt ? String(selectedOpt.optionText) === String(question.correctAnswer) : false;
    } else {
      // DB-sourced question: look up whether the SELECTED option is correct, and separately
      // fetch the text of the ACTUAL correct option for the feedback message. Previously this
      // reused the selected option's own text as "correctAnswerText", so picking any wrong
      // answer echoed that same wrong answer back as if it were correct.
      const selectedRows = await query('SELECT id, question_id, option_text, is_correct FROM question_options WHERE id = ?', [Number(selectedOptionId)]).catch(() => []);
      const dbOption = selectedRows && selectedRows[0] ? selectedRows[0] : null;
      isCorrect = dbOption ? Boolean(dbOption.is_correct) : false;

      const correctQuestionId = dbOption ? dbOption.question_id : (Number(qId) || null);
      if (correctQuestionId) {
        const correctRows = await query('SELECT option_text FROM question_options WHERE question_id = ? AND is_correct = 1 LIMIT 1', [correctQuestionId]).catch(() => []);
        if (correctRows && correctRows[0]) {
          correctAnswerText = correctRows[0].option_text;
        }
      }
    }
  } else {
    // No attached runtime question (older/edge case): fall back to a plain DB lookup, same fix as above.
    const selectedRows = await query('SELECT id, question_id, option_text, is_correct FROM question_options WHERE id = ?', [Number(selectedOptionId)]).catch(() => []);
    const dbOption = selectedRows && selectedRows[0] ? selectedRows[0] : null;
    isCorrect = dbOption ? Boolean(dbOption.is_correct) : false;

    const correctQuestionId = dbOption ? dbOption.question_id : (Number(qId) || null);
    if (correctQuestionId) {
      const correctRows = await query('SELECT option_text FROM question_options WHERE question_id = ? AND is_correct = 1 LIMIT 1', [correctQuestionId]).catch(() => []);
      if (correctRows && correctRows[0]) {
        correctAnswerText = correctRows[0].option_text;
      }
    }
  }

  const answeredAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const updatedCorrect = priorCorrect + (isCorrect ? 1 : 0);
  const updatedWrong = priorWrong + (isCorrect ? 0 : 1);
  const scorePercent = Math.round((updatedCorrect / totalQuestions) * 100);

  if (dbSession) {
    const isNumericOption = /^\d+$/.test(String(selectedOptionId));
    if (isNumericOption) {
      await query(
        'INSERT INTO answers (session_id, question_id, selected_option_id, is_correct, response_time_ms, answered_at) VALUES (?, ?, ?, ?, ?, ?)',
        [dbSession.id, Number(qId) || null, Number(selectedOptionId), isCorrect ? 1 : 0, payload.responseTimeMs || null, answeredAt]
      ).catch((err) => console.error('Could not persist answer row:', err.message || err));
    }

    await query(
      'UPDATE learning_sessions SET correct_answers = ?, wrong_answers = ?, score_percent = ?, updated_at = NOW() WHERE id = ?',
      [updatedCorrect, updatedWrong, scorePercent, dbSession.id]
    ).catch((err) => console.error('Could not update session aggregates:', err.message || err));
  }

  if (runtimeSess) {
    runtimeSess.correct_answers = updatedCorrect;
    runtimeSess.wrong_answers = updatedWrong;
    runtimeSess.score_percent = scorePercent;
  }

  const childIdForAlert = (dbSession && dbSession.child_id) || (runtimeSess && runtimeSess.child_id);
  const categoryIdForProgress = (dbSession && dbSession.category_id) || (runtimeSess && runtimeSess.category_id);
  if (childIdForAlert) {
    await updateProgress(childIdForAlert, categoryIdForProgress, isCorrect);
  }
  if (!isCorrect && childIdForAlert) {
    let categoryNameForAlert = runtimeSess && runtimeSess.category_name;
    if (!categoryNameForAlert && categoryIdForProgress) {
      const catRows = await query('SELECT name, code FROM categories WHERE id = ?', [categoryIdForProgress]).catch(() => []);
      categoryNameForAlert = catRows && catRows[0] ? (catRows[0].name || catRows[0].code) : null;
    }
    await recordParentAlertIfNeeded({
      childId: childIdForAlert,
      sessionId: (dbSession && dbSession.id) || (runtimeSess && runtimeSess.id) || null,
      wrongAnswers: updatedWrong,
      totalQuestions,
      categoryName: categoryNameForAlert,
      runtimeSess
    });
  }

  // Give the child a clear right/wrong signal per question, not just the running
  // totals — previously nothing told them which answer was correct until the very
  // end of the session.
  const baseFeedback = getFeedbackMessage(isCorrect);
  const feedback = isCorrect || !correctAnswerText
    ? baseFeedback
    : `${baseFeedback} The correct answer is "${correctAnswerText}".`;

  return {
    correct: isCorrect,
    correctAnswer: correctAnswerText,
    feedback,
    scorePercent,
    correctAnswers: updatedCorrect,
    wrongAnswers: updatedWrong
  };
}

// Builds the friendly, adaptive part of a session result (message, recommendation,
// next difficulty, rewards, optional parent support note). This used to be computed
// nowhere at all — the functions existed in utils/adaptiveLearning.js but were never
// called, so the frontend's ResultPage received none of the fields it expected.
async function buildAdaptiveResult({ childId, categoryId, categoryName, levelLabel, scorePercent, correctCount, streak }) {
  const resultMessage = getResultMessage(scorePercent);
  const recommendation = getAdaptiveRecommendation({
    score: scorePercent,
    categoryName: categoryName || 'this topic',
    currentLevelLabel: levelLabel || 'the current level'
  });
  const nextDifficulty = getNextDifficulty(scorePercent);
  const rewardBundle = getRewardBundle({ score: scorePercent, correctAnswers: correctCount, streak });

  let supportWarning = null;
  try {
    if (childId) {
      const progressRows = await query(
        'SELECT average_score, repeated_mistakes, mastery_level FROM progress WHERE child_id = ?',
        [childId]
      );
      if (progressRows && progressRows.length) {
        const overallAverage = Math.round(
          progressRows.reduce((sum, p) => sum + Number(p.average_score || 0), 0) / progressRows.length
        );
        const repeatedMistakes = Math.max(...progressRows.map((p) => Number(p.repeated_mistakes || 0)));
        const weakCategoriesCount = progressRows.filter((p) => p.mastery_level === 'Needs Help').length;
        if (shouldCreateLearningSupportWarning({ overallAverage, repeatedMistakes, weakCategoriesCount })) {
          supportWarning = getLearningSupportWarning();
        }
      }
    }
  } catch (e) {
    // non-fatal: the result page still works without the support note
  }

  return { resultMessage, recommendation, nextDifficulty, rewardBundle, supportWarning };
}

// Finds the longest run of consecutive correct answers for a session, used to award
// the "streak-builder" badge. Falls back to the correct-answer count when per-answer
// order isn't available (bank-sourced questions aren't persisted to the answers table).
async function getSessionStreak(sessionId, fallbackCorrectCount) {
  try {
    const rows = await query('SELECT is_correct FROM answers WHERE session_id = ? ORDER BY id ASC', [sessionId]);
    if (!rows || rows.length === 0) return fallbackCorrectCount;
    let streak = 0;
    let maxStreak = 0;
    for (const row of rows) {
      if (row.is_correct) {
        streak += 1;
        maxStreak = Math.max(maxStreak, streak);
      } else {
        streak = 0;
      }
    }
    return maxStreak || fallbackCorrectCount;
  } catch (e) {
    return fallbackCorrectCount;
  }
}

export async function completeSession(sessionId) {
  const sessionRows = await query('SELECT * FROM learning_sessions WHERE id = ?', [Number(sessionId)]).catch(() => []);
  const runtimeSess = runtimeStore.sessions.find((s) => s.id === Number(sessionId) || s.id === sessionId);

  if ((!sessionRows || sessionRows.length === 0) && !runtimeSess) {
    const error = new Error('Session not found.');
    error.status = 404;
    throw error;
  }

  if (sessionRows && sessionRows.length > 0) {
    const session = sessionRows[0];
    const answers = await query('SELECT COUNT(*) AS correct FROM answers WHERE session_id = ? AND is_correct = 1', [session.id]);
    const wrong = await query('SELECT COUNT(*) AS wrong FROM answers WHERE session_id = ? AND is_correct = 0', [session.id]);
    const dbCorrectCount = answers && answers[0] ? Number(answers[0].correct) : 0;
    const dbWrongCount = wrong && wrong[0] ? Number(wrong[0].wrong) : 0;

    // Some answers may have been bank-sourced and only tracked on the runtime session
    // (their option ids are not real DB rows), so use whichever count is higher/most complete.
    const correctCount = Math.max(dbCorrectCount, (runtimeSess && runtimeSess.correct_answers) || 0);
    const wrongCount = Math.max(dbWrongCount, (runtimeSess && runtimeSess.wrong_answers) || 0);
    const total = session.total_questions || 5;
    const scorePercent = Math.round((correctCount / total) * 100);

    const completedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await query(
      'UPDATE learning_sessions SET status = ?, completed_at = ?, correct_answers = ?, wrong_answers = ?, score_percent = ?, updated_at = NOW() WHERE id = ?',
      ['Completed', completedAt, correctCount, wrongCount, scorePercent, session.id]
    );

    let categoryName = null;
    let levelLabel = null;
    if (session.category_id) {
      const catRows = await query('SELECT name, code FROM categories WHERE id = ?', [session.category_id]).catch(() => []);
      if (catRows && catRows[0]) categoryName = catRows[0].name || catRows[0].code;
    }
    if (session.level_id) {
      const lvlRows = await query('SELECT label, code FROM learning_levels WHERE id = ?', [session.level_id]).catch(() => []);
      if (lvlRows && lvlRows[0]) levelLabel = lvlRows[0].label || lvlRows[0].code;
    }

    const streak = await getSessionStreak(session.id, correctCount);
    const adaptive = await buildAdaptiveResult({
      childId: session.child_id,
      categoryId: session.category_id,
      categoryName,
      levelLabel,
      scorePercent,
      correctCount,
      streak
    });

    const rewardOutcome = await applyRewardsToChild({ childId: session.child_id, sessionId: session.id, rewardBundle: adaptive.rewardBundle });
    const pointsSummary = await updateChildPoints(session.child_id, correctCount, wrongCount).catch(() => null);
    adaptive.rewardBundle = { ...adaptive.rewardBundle, stickersEarned: rewardOutcome?.stickersEarned || [] };

    return {
      sessionId: session.id,
      score: scorePercent,
      scorePercent,
      correctAnswers: correctCount,
      wrongAnswers: wrongCount,
      completedAt,
      ...adaptive,
      points: pointsSummary?.points,
      rank: pointsSummary?.rank
    };
  }

  // Pure runtime-mode session (DB insert failed at start time)
  const total = runtimeSess.total_questions || 5;
  const correctCount = runtimeSess.correct_answers || 0;
  const wrongCount = runtimeSess.wrong_answers || 0;
  const scorePercent = Math.round((correctCount / total) * 100);
  runtimeSess.status = 'Completed';
  runtimeSess.completed_at = new Date().toISOString();

  let categoryName = null;
  let levelLabel = null;
  if (runtimeSess.category_id) {
    const catRows = await query('SELECT name, code FROM categories WHERE id = ?', [runtimeSess.category_id]).catch(() => []);
    if (catRows && catRows[0]) categoryName = catRows[0].name || catRows[0].code;
  }
  if (runtimeSess.level_id) {
    const lvlRows = await query('SELECT label, code FROM learning_levels WHERE id = ?', [runtimeSess.level_id]).catch(() => []);
    if (lvlRows && lvlRows[0]) levelLabel = lvlRows[0].label || lvlRows[0].code;
  }

  const adaptive = await buildAdaptiveResult({
    childId: runtimeSess.child_id,
    categoryId: runtimeSess.category_id,
    categoryName,
    levelLabel,
    scorePercent,
    correctCount,
    streak: correctCount
  });

  const rewardOutcome = await applyRewardsToChild({ childId: runtimeSess.child_id, sessionId: runtimeSess.id, rewardBundle: adaptive.rewardBundle });
  const pointsSummary = await updateChildPoints(runtimeSess.child_id, correctCount, wrongCount).catch(() => null);
  adaptive.rewardBundle = { ...adaptive.rewardBundle, stickersEarned: rewardOutcome?.stickersEarned || [] };

  return {
    sessionId: runtimeSess.id,
    score: scorePercent,
    scorePercent,
    correctAnswers: correctCount,
    wrongAnswers: wrongCount,
    completedAt: runtimeSess.completed_at,
    ...adaptive,
    points: pointsSummary?.points,
    rank: pointsSummary?.rank
  };
}

// ---------------------------------------------------------------------------
// Dashboards
// ---------------------------------------------------------------------------

export async function getDashboardSummary(childId) {
  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const siblings = await listChildrenForParent(child.parent_id);

  const statsRows = await query(
    `SELECT COUNT(*) AS total_sessions,
            SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_sessions,
            AVG(CASE WHEN status = 'Completed' THEN score_percent ELSE NULL END) AS average_score
     FROM learning_sessions WHERE child_id = ?`,
    [child.id]
  );
  const stats = statsRows[0] || {};

  const recentSessionRows = await query(
    `SELECT ls.id, ls.status, ls.score_percent, ls.correct_answers, ls.wrong_answers, ls.total_questions,
            ls.started_at, ls.completed_at, c.name AS category_name
     FROM learning_sessions ls
     LEFT JOIN categories c ON c.id = ls.category_id
     WHERE ls.child_id = ?
     ORDER BY ls.started_at DESC LIMIT 10`,
    [child.id]
  );
  // Map to the camelCase shape the frontend (ParentDashboardPage/ChildDashboardPage) expects.
  const recentSessions = recentSessionRows.map((s) => ({
    id: s.id,
    status: s.status,
    scorePercent: s.score_percent,
    correctAnswers: s.correct_answers,
    wrongAnswers: s.wrong_answers,
    totalQuestions: s.total_questions,
    startedAt: s.started_at,
    completedAt: s.completed_at,
    categoryName: s.category_name || 'General practice'
  }));

  const alerts = await query(
    'SELECT id, alert_type, severity, message, is_read, created_at FROM parent_alerts WHERE child_id = ? ORDER BY created_at DESC LIMIT 10',
    [child.id]
  );

  const rewards = await query('SELECT * FROM rewards ORDER BY id');

  // Earned badges for this specific child (what ChildDashboardPage shows as "Earned badges").
  const badges = await query(
    'SELECT b.id, b.title, b.icon, cb.earned_at FROM child_badges cb JOIN badges b ON b.id = cb.badge_id WHERE cb.child_id = ? ORDER BY cb.earned_at DESC',
    [child.id]
  );

  // Per-category progress, used for "strong areas" / "needs practice" on both dashboards.
  const progressRows = await query(
    `SELECT p.id, p.category_id, p.total_attempted, p.correct_answers, p.wrong_answers, p.average_score,
            p.mastery_level, p.repeated_mistakes, p.last_practiced_at, c.name AS category_name
     FROM progress p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.child_id = ?
     ORDER BY p.average_score DESC`,
    [child.id]
  );
  const progress = progressRows.map((p) => ({
    id: p.id,
    categoryId: p.category_id,
    categoryName: p.category_name || 'General practice',
    totalAttempted: p.total_attempted,
    correctAnswers: p.correct_answers,
    wrongAnswers: p.wrong_answers,
    averageScore: p.average_score,
    masteryLevel: p.mastery_level,
    repeatedMistakes: p.repeated_mistakes,
    lastPracticedAt: p.last_practiced_at
  }));
  const strongAreas = progress.filter((p) => p.averageScore >= 70);
  const needsPractice = progress.filter((p) => p.averageScore < 70);

  // Total questions the child has actually answered across every category — the
  // dashboard used to have nothing wired up for this, so it always showed 0.
  const totalQuestionsAttempted = progress.reduce((sum, p) => sum + Number(p.totalAttempted || 0), 0);

  // A single friendly note for the Progress page: the most recent parent alert if one
  // exists, otherwise a generated tip aimed at the child's weakest category, otherwise
  // a gentle default when there isn't any session data yet.
  let recommendation = 'Start a learning session to see personalized recommendations here.';
  if (alerts && alerts.length) {
    recommendation = alerts[0].message;
  } else if (progress.length) {
    const weakest = [...progress].sort((a, b) => a.averageScore - b.averageScore)[0];
    recommendation = getAdaptiveRecommendation({
      score: weakest.averageScore,
      categoryName: weakest.categoryName,
      currentLevelLabel: child.currentLevelLabel || 'the current level'
    });
  }

  const totalCorrectAnswers = progress.reduce((sum, p) => sum + Number(p.correctAnswers || 0), 0);

  return {
    child,
    children: siblings,
    overview: {
      totalChildren: siblings.length,
      totalSessions: Number(stats.total_sessions || 0),
      completedSessions: Number(stats.completed_sessions || 0),
      averageScore: stats.average_score ? Math.round(Number(stats.average_score)) : 0,
      correctAnswers: totalCorrectAnswers,
      totalQuestionsAttempted,
      totalStars: child.totalStars,
      totalCoins: child.totalCoins,
      learningStreak: child.learningStreak,
      points: child.points,
      rankPosition: child.rankPosition
    },
    recommendation,
    progress,
    strongAreas,
    needsPractice,
    recentSessions,
    alerts,
    rewards,
    badges
  };
}

export async function getTeacherOverview() {
  const childRows = await query(`${CHILD_SELECT_WITH_LEVEL} ORDER BY children.created_at DESC`);
  const averageScoreRows = await query(
    `SELECT child_id, AVG(score_percent) AS average_score
     FROM learning_sessions WHERE status = 'Completed' GROUP BY child_id`
  );
  const averageScoreByChild = new Map(averageScoreRows.map((r) => [r.child_id, Math.round(Number(r.average_score))]));
  const children = childRows.map((row) => ({
    ...normalizeChildRecord(row),
    averageScore: averageScoreByChild.get(row.id) || 0
  }));

  const totalRow = await query('SELECT COUNT(*) AS total FROM learning_sessions');
  const recentSessions = await query(
    `SELECT ls.*, c.name AS child_name
     FROM learning_sessions ls LEFT JOIN children c ON c.id = ls.child_id
     ORDER BY ls.started_at DESC LIMIT 10`
  );
  const learningAreas = await listCategories();

  return {
    role: 'Teacher',
    children,
    totalSessions: Number(totalRow[0]?.total || 0),
    learningAreas,
    recentSessions
  };
}

export async function getAdminOverview() {
  const users = await listUsers();
  const childRows = await query('SELECT * FROM children ORDER BY created_at DESC');
  const sessions = await query(
    `SELECT ls.*, c.name AS child_name
     FROM learning_sessions ls LEFT JOIN children c ON c.id = ls.child_id
     ORDER BY ls.started_at DESC LIMIT 20`
  );
  const rewards = await query('SELECT * FROM rewards ORDER BY id');
  const badges = await query('SELECT * FROM badges ORDER BY id');
  const learningAreas = await listCategories();
  const parentAlerts = await query(
    `SELECT pa.*, c.name AS child_name
     FROM parent_alerts pa LEFT JOIN children c ON c.id = pa.child_id
     ORDER BY pa.created_at DESC LIMIT 20`
  );
  const questionCountRow = await query('SELECT COUNT(*) AS total FROM questions');
  const sessionCountRow = await query('SELECT COUNT(*) AS total FROM learning_sessions');

  return {
    role: 'Admin',
    users,
    children: childRows.map(normalizeChildRecord),
    sessions,
    rewards,
    badges,
    learningAreas,
    parentAlerts,
    // AdminDashboardPage reads dashboard.counts for its top stat cards.
    counts: {
      totalUsers: users.length,
      totalChildren: childRows.length,
      totalQuestions: Number(questionCountRow[0]?.total || 0),
      totalSessions: Number(sessionCountRow[0]?.total || 0)
    }
  };
}

export async function listParentAlerts(parentId) {
  return query(
    `SELECT pa.* FROM parent_alerts pa
     JOIN children c ON c.id = pa.child_id
     WHERE c.parent_id = ?
     ORDER BY pa.created_at DESC LIMIT 20`,
    [Number(parentId)]
  );
}

// ---------------------------------------------------------------------------
// Admin: question bank management (previously fake — never touched the DB)
// ---------------------------------------------------------------------------

export async function listQuestions(filters = {}) {
  const params = [];
  let where = '1 = 1';
  if (filters.categoryId) {
    where += ' AND q.category_id = ?';
    params.push(Number(filters.categoryId));
  }
  if (filters.levelId) {
    where += ' AND q.level_id = ?';
    params.push(Number(filters.levelId));
  }

  const rows = await query(
    `SELECT q.id, q.category_id, q.level_id, q.question_text, q.question_image, q.question_audio,
            q.explanation, q.difficulty, q.language, q.is_active,
            c.name AS category_name, lv.label AS level_label
     FROM questions q
     LEFT JOIN categories c ON c.id = q.category_id
     LEFT JOIN learning_levels lv ON lv.id = q.level_id
     WHERE ${where} ORDER BY q.id DESC LIMIT 200`,
    params
  );

  const questions = [];
  for (const row of rows) {
    const options = await query(
      'SELECT id, option_text, option_image, is_correct FROM question_options WHERE question_id = ? ORDER BY sort_order',
      [row.id]
    );
    questions.push({
      id: row.id,
      categoryId: row.category_id,
      levelId: row.level_id,
      categoryName: row.category_name,
      levelLabel: row.level_label,
      questionText: row.question_text,
      questionImage: row.question_image,
      questionAudio: row.question_audio,
      explanation: row.explanation,
      difficulty: row.difficulty,
      language: row.language,
      isActive: Boolean(row.is_active),
      options: options.map((o) => ({ id: o.id, optionText: o.option_text, optionImage: o.option_image, isCorrect: Boolean(o.is_correct) }))
    });
  }
  return questions;
}

export async function upsertQuestion(payload) {
  const categoryId = Number(payload.categoryId || payload.category_id);
  const levelId = Number(payload.levelId || payload.level_id) || null;
  const questionText = String(payload.questionText || '').trim();
  const questionImage = payload.questionImage || null;
  const questionAudio = payload.questionAudio || null;
  const explanation = payload.explanation || null;
  const difficulty = payload.difficulty || 'easy';
  const language = payload.language || 'English';
  const options = Array.isArray(payload.options) ? payload.options.filter((o) => String(o.optionText || '').trim()) : [];

  if (!categoryId || !questionText) {
    const error = new Error('Category and question text are required.');
    error.status = 400;
    throw error;
  }
  if (options.length < 2) {
    const error = new Error('At least two answer options are required.');
    error.status = 400;
    throw error;
  }
  if (!options.some((o) => o.isCorrect)) {
    const error = new Error('At least one option must be marked as correct.');
    error.status = 400;
    throw error;
  }

  let questionId = payload.id ? Number(payload.id) : null;

  if (questionId) {
    await query(
      `UPDATE questions
       SET category_id = ?, level_id = ?, question_text = ?, question_image = ?, question_audio = ?,
           explanation = ?, difficulty = ?, language = ?, updated_at = NOW()
       WHERE id = ?`,
      [categoryId, levelId, questionText, questionImage, questionAudio, explanation, difficulty, language, questionId]
    );
    await query('DELETE FROM question_options WHERE question_id = ?', [questionId]);
  } else {
    const result = await query(
      `INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [categoryId, levelId, questionText, questionImage, questionAudio, explanation, difficulty, language]
    );
    questionId = result.insertId;
  }

  let sortOrder = 1;
  for (const option of options) {
    await query(
      'INSERT INTO question_options (question_id, option_text, option_image, is_correct, sort_order) VALUES (?, ?, ?, ?, ?)',
      [questionId, String(option.optionText).trim(), option.optionImage || null, option.isCorrect ? 1 : 0, sortOrder]
    );
    sortOrder += 1;
  }

  return { id: questionId, categoryId, levelId, questionText };
}

export async function deleteQuestion(questionId) {
  await query('DELETE FROM questions WHERE id = ?', [Number(questionId)]);
  return { deleted: Number(questionId) };
}

export function getFallbackData() {
  return clone(runtimeStore);
}

// Builds the "Rewards" view for a child: which star milestones are unlocked (pure threshold
// check against total_stars, nothing stored), which coin-shop items the child can currently
// afford (based on total_coins), and the redemption history so the parent can see what
// real-world rewards they still owe the child.
export async function getRewardsOverview(childId) {
  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const starMilestones = STAR_MILESTONES.map((milestone) => ({
    ...milestone,
    unlocked: child.totalStars >= milestone.stars
  }));

  const coinShopItems = COIN_SHOP_ITEMS.map((item) => ({
    ...item,
    affordable: child.totalCoins >= item.cost
  }));

  const history = await query(
    'SELECT id, item_code, item_title, cost_coins, redeemed_at FROM reward_redemptions WHERE child_id = ? ORDER BY redeemed_at DESC LIMIT 20',
    [Number(childId)]
  ).catch(() => []);

  return {
    totalStars: child.totalStars,
    totalCoins: child.totalCoins,
    starMilestones,
    coinShopItems,
    redemptionHistory: history.map((row) => ({
      id: row.id,
      itemCode: row.item_code,
      itemTitle: row.item_title,
      costCoins: row.cost_coins,
      redeemedAt: row.redeemed_at
    }))
  };
}

// Spends coins on a coin-shop item: validates the item exists and the child can afford it,
// deducts the cost from children.total_coins, and logs the redemption so the parent can see
// (and actually go give) the real-world reward. Throws a 400 if the item is unknown or the
// child doesn't have enough coins, so the controller can turn that into a clean error response.
export async function redeemRewardItem(childId, itemCode) {
  const item = COIN_SHOP_ITEMS.find((entry) => entry.code === itemCode);
  if (!item) {
    const error = new Error('Unknown reward item.');
    error.status = 400;
    throw error;
  }

  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  if (child.totalCoins < item.cost) {
    const error = new Error(`Not enough coins. Needs ${item.cost}, has ${child.totalCoins}.`);
    error.status = 400;
    throw error;
  }

  await query('UPDATE children SET total_coins = total_coins - ? WHERE id = ?', [item.cost, Number(childId)]);
  await query(
    'INSERT INTO reward_redemptions (child_id, item_code, item_title, cost_coins) VALUES (?, ?, ?, ?)',
    [Number(childId), item.code, item.title, item.cost]
  );

  return getRewardsOverview(childId);
}

// ---------------------------------------------------------------------------
// Stickers: a separate, purely fun collectible system layered on top of the same
// stars/coins a child already earns from sessions.
//
// - FREE stickers unlock automatically every STAR_PER_STICKER (10) stars - no
//   purchase, no table of "which stickers does this child own": it's derived from
//   total_stars via stickerForMilestone/computeNewlyEarnedStickers above.
// - PREMIUM stickers are bought with coins (500+) and, once bought, are owned forever.
//   Ownership is logged in the same `reward_redemptions` table the coin shop already
//   uses (item_code/item_title/cost_coins) - a premium sticker purchase is really just
//   a "coin-shop redemption" whose item happens to be a sticker, so no new table is
//   needed there either.
// ---------------------------------------------------------------------------

export async function getStickerOverview(childId) {
  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const totalStickersEarned = Math.floor(child.totalStars / STAR_PER_STICKER);
  const nextMilestoneStars = (totalStickersEarned + 1) * STAR_PER_STICKER;
  const starsUntilNextSticker = Math.max(nextMilestoneStars - child.totalStars, 0);

  // Build the earned list in the order stickers were first unlocked, folding repeats
  // (once the child has cycled through the whole pool more than once) into a count.
  const earnedByCode = new Map();
  for (let milestone = 1; milestone <= totalStickersEarned; milestone += 1) {
    const sticker = stickerForMilestone(milestone);
    const existing = earnedByCode.get(sticker.code);
    if (existing) {
      existing.count += 1;
    } else {
      earnedByCode.set(sticker.code, { ...sticker, count: 1, firstEarnedMilestone: milestone });
    }
  }
  const earnedFreeStickers = Array.from(earnedByCode.values()).sort((a, b) => a.firstEarnedMilestone - b.firstEarnedMilestone);
  const lockedFreeStickerCount = Math.max(FREE_STICKER_POOL.length - earnedFreeStickers.length, 0);

  const purchases = await query(
    `SELECT id, item_code, item_title, cost_coins, redeemed_at FROM reward_redemptions
     WHERE child_id = ? AND item_code LIKE 'premium-%' ORDER BY redeemed_at DESC LIMIT 50`,
    [Number(childId)]
  ).catch(() => []);
  const ownedCodes = new Set(purchases.map((row) => row.item_code));

  const premiumStickers = PREMIUM_STICKERS.map((item) => ({
    ...item,
    owned: ownedCodes.has(item.code),
    affordable: child.totalCoins >= item.cost
  }));

  return {
    totalStars: child.totalStars,
    totalCoins: child.totalCoins,
    starPerSticker: STAR_PER_STICKER,
    starsUntilNextSticker,
    totalStickersEarned,
    lockedFreeStickerCount,
    earnedFreeStickers,
    premiumStickers,
    purchaseHistory: purchases.map((row) => ({
      id: row.id,
      itemCode: row.item_code,
      itemTitle: row.item_title,
      costCoins: row.cost_coins,
      redeemedAt: row.redeemed_at
    }))
  };
}

export async function buyPremiumSticker(childId, stickerCode) {
  const item = PREMIUM_STICKERS.find((entry) => entry.code === stickerCode);
  if (!item) {
    const error = new Error('Unknown sticker.');
    error.status = 400;
    throw error;
  }

  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const alreadyOwned = await query(
    "SELECT id FROM reward_redemptions WHERE child_id = ? AND item_code = ? LIMIT 1",
    [Number(childId), item.code]
  ).catch(() => []);
  if (alreadyOwned && alreadyOwned.length > 0) {
    const error = new Error('Sticker already owned.');
    error.status = 400;
    throw error;
  }

  if (child.totalCoins < item.cost) {
    const error = new Error(`Not enough coins. Needs ${item.cost}, has ${child.totalCoins}.`);
    error.status = 400;
    throw error;
  }

  await query('UPDATE children SET total_coins = total_coins - ? WHERE id = ?', [item.cost, Number(childId)]);
  await query(
    'INSERT INTO reward_redemptions (child_id, item_code, item_title, cost_coins) VALUES (?, ?, ?, ?)',
    [Number(childId), item.code, item.title, item.cost]
  );

  return getStickerOverview(childId);
}