
import { query } from '../config/db.js';
import { getChildProfile } from './neurolearnService.js';
import { generateCuratedLessonPlan } from './aiVideoPlanService.js';
import { getCuratedVideoForCategory } from '../data/curatedVideoLibrary.js';
import {
  POINTS_PER_CORRECT_ANSWER,
  VIDEO_QUESTION_CORRECT_STARS,
  VIDEO_FINAL_CHALLENGE_BONUS_STARS,
  VIDEO_LESSON_COMPLETION_STARS,
  VIDEO_LESSON_COMPLETION_COINS
} from '../data/videoLearningConfig.js';

function safeJsonParse(text, fallback) {
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch (e) {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Weak-area lookup — reuses the EXISTING `progress` table (rule 2 / rule 5).
// NeuroLearn only tracks mistakes at category granularity (average_score,
// repeated_mistakes), not per-concept (e.g. not "Elephant" vs "Giraffe"
// specifically) — so this returns a category-level weak-area description
// rather than inventing a new, more granular mistake-tracking table.
// ---------------------------------------------------------------------------
async function getWeakConceptSummary(childId, categoryId) {
  const rows = await query('SELECT average_score, repeated_mistakes, mastery_level FROM progress WHERE child_id = ? AND category_id = ?', [childId, categoryId]).catch(() => []);
  if (!rows || !rows[0]) return [];
  const p = rows[0];
  const isWeak = Number(p.average_score) < 70 || Number(p.repeated_mistakes) >= 2 || p.mastery_level === 'Needs Help';
  if (!isWeak) return [];
  return [`recent practice score ${p.average_score}% with ${p.repeated_mistakes} repeated mistake(s) in this category — go a little slower and more visual here`];
}

async function resolveChildLevelAndCategory(childId, categoryId) {
  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const catRows = await query('SELECT id, name, code, age_group_code FROM categories WHERE id = ?', [Number(categoryId)]).catch(() => []);
  const category = catRows && catRows[0] ? catRows[0] : null;
  if (!category) {
    const error = new Error('Category not found.');
    error.status = 404;
    throw error;
  }

  return { child, category };
}

async function findExistingLesson(categoryId, ageGroup, levelId, learningObjective) {
  const rows = await query(
    `SELECT * FROM ai_video_lessons WHERE category_id = ? AND age_group_code = ? AND (level_id = ? OR (level_id IS NULL AND ? IS NULL)) AND learning_objective = ? LIMIT 1`,
    [categoryId, ageGroup, levelId, levelId, learningObjective]
  ).catch(() => []);
  return rows && rows[0] ? rows[0] : null;
}

async function ensureProgressRow(childId, lessonId) {
  // Ensures a per-child progress row exists so resume/points tracking works
  // from the very first request (rule 16 / rule 17), without duplicating on repeat calls.
  await query(`INSERT IGNORE INTO child_video_progress (child_id, lesson_id, status) VALUES (?, ?, 'in_progress')`, [Number(childId), lessonId]).catch(() => {});
}

// ---------------------------------------------------------------------------
// Lesson lookup / cache-first creation (rule 24 — never regenerate an existing
// combo). The cache key is (category, age group, level, learning objective) —
// NOT per-child — so every child at the same age/level/category reuses the
// same generated lesson.
// ---------------------------------------------------------------------------
export async function getOrStartLesson({ childId, categoryId }) {
  const { child, category } = await resolveChildLevelAndCategory(childId, categoryId);

  const learningObjective = `Understand and recognize: ${category.name}`;
  const ageGroup = child.ageGroup;
  const levelId = child.currentLevelId || null;

  let lesson = await findExistingLesson(category.id, ageGroup, levelId, learningObjective);

  // Cache hit: a ready lesson already exists for this exact combo — reuse it
  // immediately, no Gemini call, no cost (rule 24).
  if (lesson && lesson.generation_status === 'ready') {
    await ensureProgressRow(childId, lesson.id);
    return getLessonStatus(lesson.id);
  }

  const curated = getCuratedVideoForCategory(category.code);

  if (!curated) {
    // No curated video is mapped for this category yet — this is a CONTENT
    // gap (fix: add an entry to curatedVideoLibrary.js), not a crash (rule 25).
    if (!lesson) {
      const weakConcepts = await getWeakConceptSummary(childId, category.id);
      const insertResult = await query(
        `INSERT INTO ai_video_lessons (category_id, age_group_code, level_id, learning_objective, weak_concepts, title, plan_json, generation_status, generation_error, generation_error_code)
         VALUES (?, ?, ?, ?, ?, ?, '{}', 'failed', ?, 'NO_CURATED_VIDEO')`,
        [category.id, ageGroup, levelId, learningObjective, weakConcepts.join('; ') || null, category.name, `No curated video is set up yet for "${category.name}".`]
      );
      lesson = { id: insertResult.insertId };
    }
    await ensureProgressRow(childId, lesson.id);
    return getLessonStatus(lesson.id);
  }

  const weakConcepts = lesson ? (lesson.weak_concepts || '').split('; ').filter(Boolean) : await getWeakConceptSummary(childId, category.id);

  if (!lesson) {
    try {
      const insertResult = await query(
        `INSERT INTO ai_video_lessons (category_id, age_group_code, level_id, learning_objective, weak_concepts, title, plan_json, generation_status)
         VALUES (?, ?, ?, ?, ?, ?, '{}', 'pending')`,
        [category.id, ageGroup, levelId, learningObjective, weakConcepts.join('; ') || null, curated.title]
      );
      lesson = { id: insertResult.insertId };
    } catch (e) {
      // Duplicate-key race: another concurrent request created this exact
      // combo a moment ago — reuse that row instead of erroring or generating twice.
      lesson = await findExistingLesson(category.id, ageGroup, levelId, learningObjective);
    }
  }

  // Generation is now a single, fast Gemini TEXT call (no Veo, no long
  // background job/polling needed anymore — rule 23 is trivially satisfied
  // because there's nothing slow left to wait for).
  await generateCuratedLessonSync(lesson.id, { child, category, learningObjective, weakConcepts, curated });

  await ensureProgressRow(childId, lesson.id);
  return getLessonStatus(lesson.id);
}

// ---------------------------------------------------------------------------
// Generates (or resumes) Nero's dialogue + questions + fun fact with Gemini,
// then attaches the ONE curated real video as the lesson's single "scene".
// Resume-safe: if this exact lesson already has a usable plan (a previous
// attempt succeeded up to this point), Gemini is NOT called again.
// ---------------------------------------------------------------------------
async function generateCuratedLessonSync(lessonId, { child, category, learningObjective, weakConcepts, curated }) {
  const rows = await query('SELECT plan_json FROM ai_video_lessons WHERE id = ?', [lessonId]).catch(() => []);
  const existingPlan = rows && rows[0] ? safeJsonParse(rows[0].plan_json, null) : null;
  const hasUsablePlan = existingPlan && Array.isArray(existingPlan.questions) && existingPlan.questions.length > 0;

  let plan = hasUsablePlan ? existingPlan : null;

  if (!plan) {
    await query('UPDATE ai_video_lessons SET generation_status = ?, generation_error = NULL, generation_error_code = NULL WHERE id = ?', ['generating_plan', lessonId]);
    try {
      plan = await generateCuratedLessonPlan({
        age: child.age,
        ageGroup: child.ageGroup,
        levelLabel: child.currentLevelLabel,
        categoryName: category.name,
        learningObjective,
        weakConcepts,
        videoTitle: curated.title
      });
    } catch (e) {
      const isQuota = e && e.code === 'QUOTA_EXCEEDED';
      await query('UPDATE ai_video_lessons SET generation_status = ?, generation_error = ?, generation_error_code = ? WHERE id = ?', [
        'failed',
        (e && e.message) || 'Lesson plan generation failed.',
        isQuota ? 'QUOTA_EXCEEDED' : 'GENERATION_FAILED',
        lessonId
      ]);
      return;
    }

    await query(
      `UPDATE ai_video_lessons SET title = ?, plan_json = ?, questions_json = ?, fun_facts_json = ?, total_scenes = 1, generation_status = 'ready', generation_error = NULL, generation_error_code = NULL WHERE id = ?`,
      [plan.title, JSON.stringify(plan), JSON.stringify(plan.questions), JSON.stringify(plan.funFacts), lessonId]
    );
  } else {
    await query('UPDATE ai_video_lessons SET generation_status = ?, generation_error = NULL, generation_error_code = NULL WHERE id = ?', ['ready', lessonId]);
  }

  // The single curated-video "scene" (idempotent upsert — safe to call again
  // on resume). `video_url` is a path on OUR OWN server (served by the
  // `/ai-videos` static route in server.js), never an external platform, so
  // playing it never navigates the child away from NeuroLearn. `visual_prompt`
  // is repurposed here to store the real clip length in seconds (used by the
  // frontend/progress tracking), since this row no longer describes a Veo
  // prompt or an outside source link.
  await query(
    `INSERT INTO ai_video_lesson_scenes (lesson_id, scene_number, scene_type, narration, character_dialogue, visual_prompt, duration_seconds, video_url, status)
     VALUES (?, 1, 'curated_video', NULL, ?, ?, ?, ?, 'ready')
     ON DUPLICATE KEY UPDATE character_dialogue = VALUES(character_dialogue), visual_prompt = VALUES(visual_prompt), duration_seconds = VALUES(duration_seconds), video_url = VALUES(video_url), status = 'ready'`,
    [lessonId, plan.welcomeDialogue, String(curated.durationSeconds || 0), curated.durationSeconds || 0, `/ai-videos/${curated.fileName}`]
  ).catch((e) => console.error('Could not insert curated video scene row:', e.message || e));

  await query('UPDATE ai_video_lessons SET scenes_ready = 1 WHERE id = ?', [lessonId]);
}

// ---------------------------------------------------------------------------
// Read endpoint
// ---------------------------------------------------------------------------
export async function getLessonStatus(lessonId) {
  const rows = await query('SELECT * FROM ai_video_lessons WHERE id = ?', [Number(lessonId)]);
  const lesson = rows && rows[0];
  if (!lesson) {
    const error = new Error('Lesson not found.');
    error.status = 404;
    throw error;
  }

  const sceneRows = await query(
    'SELECT scene_number, scene_type, narration, character_dialogue, visual_prompt, duration_seconds, video_url, status AS scene_status FROM ai_video_lesson_scenes WHERE lesson_id = ? ORDER BY scene_number',
    [lesson.id]
  ).catch(() => []);

  const plan = safeJsonParse(lesson.plan_json, {});

  return {
    id: lesson.id,
    title: lesson.title,
    status: lesson.generation_status,
    error: lesson.generation_error || null,
    errorCode: lesson.generation_error_code || null,
    totalScenes: lesson.total_scenes,
    scenesReady: lesson.scenes_ready,
    welcomeDialogue: plan.welcomeDialogue || null,
    completionDialogue: plan.completionDialogue || null,
    scenes: sceneRows.map((s) => ({
      sceneNumber: s.scene_number,
      sceneType: s.scene_type,
      narration: s.narration,
      characterDialogue: s.character_dialogue,
      sourceUrl: s.visual_prompt,
      durationSeconds: s.duration_seconds,
      videoUrl: s.video_url,
      status: s.scene_status
    })),
    // Questions/fun facts are only meaningful once the plan step is done, but
    // are safe to always include — the frontend only uses them once status is
    // 'ready'. correctAnswer is intentionally included here (server-trusted
    // content, not sent back by the child) but answers are still validated
    // server-side in submitVideoAnswer below, never trusted from the frontend directly.
    questions: safeJsonParse(lesson.questions_json, []),
    funFacts: safeJsonParse(lesson.fun_facts_json, [])
  };
}

// ---------------------------------------------------------------------------
// Progress: resume support (rule 17) + scene position tracking (rule 16)
// ---------------------------------------------------------------------------
export async function getVideoProgress(childId, lessonId) {
  const rows = await query('SELECT * FROM child_video_progress WHERE child_id = ? AND lesson_id = ?', [Number(childId), Number(lessonId)]);
  const p = rows && rows[0];
  if (!p) return null;
  return {
    currentScene: p.current_scene,
    watchedDurationSeconds: p.watched_duration_seconds,
    completionPercent: p.completion_percent,
    status: p.status,
    questionsAttempted: p.questions_attempted,
    correctAnswers: p.correct_answers,
    scorePercent: p.score_percent,
    pointsEarned: p.points_earned,
    startedAt: p.started_at,
    completedAt: p.completed_at,
    canResume: p.status === 'in_progress' && p.current_scene > 1
  };
}

export async function updateScenePosition(childId, lessonId, { sceneNumber, watchedDurationSeconds }) {
  const lessonRows = await query('SELECT total_scenes FROM ai_video_lessons WHERE id = ?', [Number(lessonId)]).catch(() => []);
  const totalScenes = lessonRows && lessonRows[0] ? Number(lessonRows[0].total_scenes || 0) : 0;
  const completionPercent = totalScenes > 0 ? Math.min(100, Math.round((Number(sceneNumber) / totalScenes) * 100)) : 0;

  await query(
    `UPDATE child_video_progress SET current_scene = ?, watched_duration_seconds = watched_duration_seconds + ?, completion_percent = ?, updated_at = NOW()
     WHERE child_id = ? AND lesson_id = ?`,
    [Number(sceneNumber) || 1, Number(watchedDurationSeconds) || 0, completionPercent, Number(childId), Number(lessonId)]
  );

  return getVideoProgress(childId, lessonId);
}

// ---------------------------------------------------------------------------
// Interactive questions (rule 13). The correct answer is ALWAYS re-checked
// against the server-stored plan_json, never trusted from the frontend
// (mirrors the security expectation already applied to the normal quiz flow —
// see submitAnswer in neurolearnService.js).
// ---------------------------------------------------------------------------
export async function submitVideoAnswer(childId, lessonId, { questionIndex, selectedOption, isFinalChallenge = false }) {
  const lessonRows = await query('SELECT questions_json FROM ai_video_lessons WHERE id = ?', [Number(lessonId)]).catch(() => []);
  const questions = safeJsonParse(lessonRows && lessonRows[0] ? lessonRows[0].questions_json : null, []);
  const question = questions[Number(questionIndex)];

  if (!question) {
    const error = new Error('Question not found for this lesson.');
    error.status = 404;
    throw error;
  }

  const isCorrect = String(selectedOption).trim() === String(question.correctAnswer).trim();
  const starsAwarded = isCorrect ? (isFinalChallenge ? VIDEO_FINAL_CHALLENGE_BONUS_STARS : VIDEO_QUESTION_CORRECT_STARS) : 0;
  const pointsAwarded = isCorrect ? POINTS_PER_CORRECT_ANSWER : 0;

  await query(
    `UPDATE child_video_progress SET questions_attempted = questions_attempted + 1, correct_answers = correct_answers + ?, points_earned = points_earned + ?, updated_at = NOW()
     WHERE child_id = ? AND lesson_id = ?`,
    [isCorrect ? 1 : 0, pointsAwarded, Number(childId), Number(lessonId)]
  );

  if (starsAwarded > 0 || pointsAwarded > 0) {
    await query('UPDATE children SET total_stars = total_stars + ?, points = GREATEST(0, points + ?) WHERE id = ?', [
      starsAwarded,
      pointsAwarded,
      Number(childId)
    ]).catch((e) => console.error('Could not award video question rewards:', e.message || e));
  }

  return {
    correct: isCorrect,
    correctAnswer: question.correctAnswer,
    starsAwarded,
    pointsAwarded,
    feedback: isCorrect ? '🎉 Amazing! You got it!' : '😊 Almost! Look carefully and try again!'
  };
}

// ---------------------------------------------------------------------------
// Completion + reward (rule 15). Reuses the existing `children` reward columns
// exactly like the quiz reward flow (see applyRewardsToChild in
// neurolearnService.js) — no second/parallel reward system.
// ---------------------------------------------------------------------------
export async function completeVideoLesson(childId, lessonId) {
  const progressRows = await query('SELECT * FROM child_video_progress WHERE child_id = ? AND lesson_id = ?', [Number(childId), Number(lessonId)]);
  const progress = progressRows && progressRows[0];
  if (!progress) {
    const error = new Error('No progress found for this lesson.');
    error.status = 404;
    throw error;
  }

  const attempted = progress.questions_attempted || 0;
  const correct = progress.correct_answers || 0;
  const scorePercent = attempted > 0 ? Math.round((correct / attempted) * 100) : 100;

  if (progress.status !== 'completed') {
    await query(
      `UPDATE child_video_progress SET status = 'completed', completion_percent = 100, score_percent = ?, points_earned = points_earned + 0, completed_at = NOW(), updated_at = NOW()
       WHERE child_id = ? AND lesson_id = ?`,
      [scorePercent, Number(childId), Number(lessonId)]
    );

    await query('UPDATE children SET total_stars = total_stars + ?, total_coins = total_coins + ? WHERE id = ?', [
      VIDEO_LESSON_COMPLETION_STARS,
      VIDEO_LESSON_COMPLETION_COINS,
      Number(childId)
    ]).catch((e) => console.error('Could not award lesson completion rewards:', e.message || e));
  }

  return {
    completed: true,
    scorePercent,
    correctAnswers: correct,
    questionsAttempted: attempted,
    starsAwarded: VIDEO_LESSON_COMPLETION_STARS,
    coinsAwarded: VIDEO_LESSON_COMPLETION_COINS,
    message: '🏆 Great job! You completed today\'s learning adventure!'
  };
}

// ---------------------------------------------------------------------------
// Parent dashboard integration (rule 18). Uses the child's EXISTING current
// level label — never a second level system.
// ---------------------------------------------------------------------------
export async function getParentVideoSummary(childId) {
  const child = await getChildProfile(childId);
  if (!child) {
    const error = new Error('Child not found.');
    error.status = 404;
    throw error;
  }

  const summaryRows = await query(
    `SELECT COUNT(*) AS videos_completed,
            COALESCE(SUM(watched_duration_seconds), 0) AS total_watched_seconds,
            COALESCE(AVG(CASE WHEN status = 'completed' THEN score_percent ELSE NULL END), 0) AS average_score
     FROM child_video_progress WHERE child_id = ? AND status = 'completed'`,
    [Number(childId)]
  ).catch(() => [{}]);
  const summary = summaryRows[0] || {};

  const byCategoryRows = await query(
    `SELECT c.name AS category_name, AVG(cvp.score_percent) AS average_score
     FROM child_video_progress cvp
     JOIN ai_video_lessons l ON l.id = cvp.lesson_id
     JOIN categories c ON c.id = l.category_id
     WHERE cvp.child_id = ? AND cvp.status = 'completed'
     GROUP BY c.id, c.name`,
    [Number(childId)]
  ).catch(() => []);

  return {
    currentLevel: child.currentLevelLabel,
    ageGroup: child.ageGroup,
    videosCompleted: Number(summary.videos_completed || 0),
    learningTimeMinutes: Math.round(Number(summary.total_watched_seconds || 0) / 60),
    averageVideoScore: Math.round(Number(summary.average_score || 0)),
    byCategory: byCategoryRows.map((r) => ({ categoryName: r.category_name, averageScore: Math.round(Number(r.average_score || 0)) }))
  };
}
