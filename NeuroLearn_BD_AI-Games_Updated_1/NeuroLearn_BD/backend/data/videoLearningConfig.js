// Single source of truth for every configurable number/model name the AI Video
// Learning feature uses.

// GEMINI — lesson dialogue/question/fun-fact generation. This is a plain text
// call to the Gemini API using the existing GEMINI_API_KEY from backend/.env
// and the exact same model name aiQuestionService.js already uses elsewhere
// in this project — not a second AI provider.
export const GEMINI_PLAN_MODEL = 'gemini-3.5-flash-lite';

// Kept here for reference only — this project's video flow uses ONE real,
// curated video per category (see curatedVideoLibrary.js) instead of
// AI-generating a clip, so no Veo call is ever made. These constants are
// unused today but documented in case Veo-based generation is added later.
export const VEO_SCENE_DURATION_SECONDS = 8;

// Lesson shape.
export const SCENES_PER_LESSON = 5;
export const QUESTIONS_PER_LESSON = 2;
export const FUN_FACTS_PER_LESSON = 1;

// REWARDS — reuses the EXISTING `children.points`, `total_stars`, `total_coins`
// columns (see backend/services/aiGamificationService.js for the same
// `points` convention already used by the quiz/points feature) rather than a
// second scoring system. A correct answer is worth the same 10 points a
// correct quiz answer is already worth elsewhere in this project.
export const POINTS_PER_CORRECT_ANSWER = 10;
export const VIDEO_QUESTION_CORRECT_STARS = 5;
export const VIDEO_FINAL_CHALLENGE_BONUS_STARS = 10;
export const VIDEO_LESSON_COMPLETION_STARS = 5;
export const VIDEO_LESSON_COMPLETION_COINS = 20;

// Caching: an existing ready lesson for the same category+ageGroup+level+
// objective combo is always reused — Gemini is never called twice for the
// same combo.