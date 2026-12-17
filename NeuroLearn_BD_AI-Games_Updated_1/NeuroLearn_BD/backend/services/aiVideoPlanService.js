// Generates the structured lesson/video PLAN with Gemini, BEFORE any Veo video
// call is made (rule 10). Reuses the exact same Gemini text-generation call
// pattern, model, and API key as aiTextService.js / aiQuestionService.js — this
// is the SAME Gemini integration already in the project, not a second one.
import { GEMINI_PLAN_MODEL, SCENES_PER_LESSON, QUESTIONS_PER_LESSON, FUN_FACTS_PER_LESSON, VEO_SCENE_DURATION_SECONDS } from '../data/videoLearningConfig.js';

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_PLAN_MODEL}:generateContent`;

async function callGeminiText(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('GEMINI_API_KEY is not set in .env — AI video lesson planning is unavailable.');
    error.status = 500;
    throw error;
  }

   const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    const error = new Error(`AI lesson plan generation failed: ${response.status} ${text}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  return (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

function stripFences(raw) {
  return raw.replace(/```json|```/g, '').trim();
}

const AGE_GUIDE = {
  '2-3': 'toddler (2-3 years old): extremely simple words, one idea per scene, mostly picture recognition, no reading required',
  '3-5': 'preschooler (3-5 years old): short simple sentences, concrete everyday vocabulary, gentle repetition',
  '5-8': 'early school age (5-8 years old): clear friendly sentences, a little more detail and reasoning, still fun and never exam-like'
};

/**
 * Builds the Gemini prompt for one dynamic lesson plan. Every input here comes
 * from the EXISTING NeuroLearn data the caller looked up (child's real age/
 * level/category/progress) — nothing is invented or recalculated by the AI
 * (rule 2 / rule 5 / rule 6: Gemini must never assign its own level).
 */
function buildPlanPrompt({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts }) {
  const ageGuide = AGE_GUIDE[ageGroup] || AGE_GUIDE['3-5'];
  const weakBlock = weakConcepts && weakConcepts.length
    ? `\nThe child has struggled recently with these specific things — give them extra, gentle attention somewhere in the lesson without making the child feel bad about it: ${weakConcepts.join(', ')}.\n`
    : '';

  return `You are an expert children's educational animator planning a short animated video lesson for a learning app used by young children in Bangladesh.

Child profile (already determined by the app — do NOT change or invent a different age/level):
- Age: ${age}
- Age group / learning level: ${ageGroup} (${levelLabel || ageGroup})
- Guidance for this age group: ${ageGuide}

Category: "${categoryName}"
Learning objective: "${learningObjective}"
${weakBlock}
A friendly recurring mascot character named "Nero" hosts every lesson: he welcomes the child, explains things, asks questions, reacts to answers, and celebrates completion.

Design a short animated learning adventure made of exactly ${SCENES_PER_LESSON} short video scenes (each scene becomes ONE separate ${VEO_SCENE_DURATION_SECONDS}-second animated video clip, so each scene's visual_prompt must describe a SINGLE short, simple, self-contained action — not a multi-part story that needs more than ${VEO_SCENE_DURATION_SECONDS} seconds to show).

Follow this scene flow:
1. Introduction — Nero welcomes the child and introduces the topic.
2. Concept explanation — Nero shows/explains the core idea simply.
3. Example — a concrete, playful example of the concept.
4. Challenge — a small fun challenge or discovery moment.
5. Summary — Nero recaps and celebrates.

Also write exactly ${QUESTIONS_PER_LESSON} interactive multiple-choice questions placed after specific scenes, and exactly ${FUN_FACTS_PER_LESSON} short child-safe fun fact(s) relevant to "${categoryName}" (use real, well-established, non-controversial facts only — if the category is Bangladesh-related, Bangladesh facts are great).

Safety rules (follow exactly):
- Everything must be child-safe, non-violent, non-scary, age-appropriate, and free of any adult content or dangerous instructions.
- Nero must always be friendly, encouraging, and never mocking.
- visual_prompt must describe ONLY colorful, friendly, 2D/cartoon-style, non-violent, non-scary imagery suitable for young children.

Respond with ONLY valid JSON, no markdown fences, no commentary, in exactly this shape:
{
  "title": "short lesson title",
  "learningObjective": "${learningObjective}",
  "scenes": [
    {
      "scene": 1,
      "sceneType": "introduction",
      "durationSeconds": ${VEO_SCENE_DURATION_SECONDS},
      "narration": "narration text for this scene",
      "characterDialogue": "what Nero says in this scene",
      "visualPrompt": "one single concrete, short, child-safe visual action for a ${VEO_SCENE_DURATION_SECONDS}-second animated clip, featuring Nero and the topic"
    }
  ],
  "questions": [
    {
      "afterScene": 2,
      "question": "question text",
      "options": ["optionA", "optionB", "optionC", "optionD"],
      "correctAnswer": "optionA",
      "points": 5
    }
  ],
  "funFacts": ["one short child-friendly fun fact"]
}`;
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function validateAndNormalizePlan(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (!Array.isArray(parsed.scenes) || !parsed.scenes.length) return null;

  const scenes = parsed.scenes
    .filter((s) => s && isNonEmptyString(s.visualPrompt))
    .map((s, idx) => ({
      scene: Number(s.scene) || idx + 1,
      sceneType: isNonEmptyString(s.sceneType) ? s.sceneType : 'story',
      durationSeconds: Number(s.durationSeconds) || VEO_SCENE_DURATION_SECONDS,
      narration: isNonEmptyString(s.narration) ? s.narration.trim() : '',
      characterDialogue: isNonEmptyString(s.characterDialogue) ? s.characterDialogue.trim() : '',
      visualPrompt: s.visualPrompt.trim()
    }));

  if (!scenes.length) return null;

  const questions = Array.isArray(parsed.questions)
    ? parsed.questions
        .filter(
          (q) =>
            q &&
            isNonEmptyString(q.question) &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            q.options.map(String).includes(String(q.correctAnswer))
        )
        .map((q) => ({
          afterScene: Number(q.afterScene) || 1,
          question: q.question.trim(),
          options: q.options.map((o) => String(o).trim()),
          correctAnswer: String(q.correctAnswer).trim(),
          points: Number.isFinite(Number(q.points)) ? Number(q.points) : 5
        }))
    : [];

  const funFacts = Array.isArray(parsed.funFacts)
    ? parsed.funFacts.filter(isNonEmptyString).map((f) => f.trim())
    : [];

  return {
    title: isNonEmptyString(parsed.title) ? parsed.title.trim() : 'Learning Adventure',
    learningObjective: isNonEmptyString(parsed.learningObjective) ? parsed.learningObjective.trim() : '',
    scenes,
    questions,
    funFacts
  };
}

/**
 * Generates ONE structured lesson plan (rule 10). Throws on hard failure
 * (missing key / network / unparseable / no usable scenes) so the caller can
 * mark the lesson row as failed and show the child-friendly fallback message
 * (rule 23 / rule 25) instead of silently returning something broken.
 */
export async function generateVideoLessonPlan({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts = [] }) {
  const prompt = buildPlanPrompt({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts });
  const raw = await callGeminiText(prompt);
  const cleaned = stripFences(raw);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const error = new Error('AI lesson plan response was not valid JSON.');
    error.status = 502;
    throw error;
  }

  const plan = validateAndNormalizePlan(parsed);
  if (!plan) {
    const error = new Error('AI lesson plan response did not contain any usable scenes.');
    error.status = 502;
    throw error;
  }

  return plan;
}

// ---------------------------------------------------------------------------
// CURATED-VIDEO lesson plan (used instead of the Veo scene plan above while
// video generation runs on a real, manually curated video instead of an
// AI-generated clip — see curatedVideoLibrary.js). Gemini is still doing
// exactly the same job it always did: writing Nero's age/level-appropriate
// dialogue and the interactive questions/fun fact, dynamically, from the
// child's REAL age/level/category/weak-area data — nothing here is
// hard-coded or templated per child. Only the video-generation call
// (Veo) is skipped in this mode.
// ---------------------------------------------------------------------------
function buildCuratedPlanPrompt({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts, videoTitle }) {
  const ageGuide = AGE_GUIDE[ageGroup] || AGE_GUIDE['3-5'];
  const weakBlock = weakConcepts && weakConcepts.length
    ? `\nThe child has struggled recently with this — give it a little extra, gentle attention without making the child feel bad about it: ${weakConcepts.join(', ')}.\n`
    : '';

  return `You are Nero, a friendly animated mascot character hosting a short learning session inside a children's educational app used by young children in Bangladesh.

Child profile (already determined by the app — do NOT change or invent a different age/level):
- Age: ${age}
- Age group / learning level: ${ageGroup} (${levelLabel || ageGroup})
- Guidance for this age group: ${ageGuide}

Category: "${categoryName}"
Learning objective: "${learningObjective}"
${weakBlock}
The child is about to watch a real educational video titled "${videoTitle}" about this topic. Write:
1. A short, warm welcome from Nero (2-3 sentences) introducing the video and the topic, in the right tone/vocabulary for this age group.
2. A short congratulatory message from Nero (1-2 sentences) said right after the video ends, before the questions.
3. Exactly 2 interactive multiple-choice questions about "${categoryName}" appropriate for this age/level (harder/more detailed for older/higher-level children, simpler and more visual for younger/lower-level children).
4. Exactly 1 short, true, well-established, non-controversial, child-safe fun fact relevant to "${categoryName}" (Bangladesh-related facts are great if the category is Bangladesh-related).

Safety rules: everything must be friendly, encouraging, non-violent, non-scary, age-appropriate, and free of any adult content. Nero is never mocking.

Respond with ONLY valid JSON, no markdown fences, no commentary, in exactly this shape:
{
  "title": "short lesson title",
  "welcomeDialogue": "Nero's welcome message",
  "completionDialogue": "Nero's short message right after the video ends",
  "questions": [
    {
      "question": "question text",
      "options": ["optionA", "optionB", "optionC", "optionD"],
      "correctAnswer": "optionA",
      "points": 5
    }
  ],
  "funFacts": ["one short child-friendly fun fact"]
}`;
}

function validateAndNormalizeCuratedPlan(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;

  const questions = Array.isArray(parsed.questions)
    ? parsed.questions
        .filter(
          (q) =>
            q &&
            isNonEmptyString(q.question) &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            q.options.map(String).includes(String(q.correctAnswer))
        )
        .map((q) => ({
          question: q.question.trim(),
          options: q.options.map((o) => String(o).trim()),
          correctAnswer: String(q.correctAnswer).trim(),
          points: Number.isFinite(Number(q.points)) ? Number(q.points) : 5
        }))
    : [];

  if (!questions.length) return null;

  const funFacts = Array.isArray(parsed.funFacts) ? parsed.funFacts.filter(isNonEmptyString).map((f) => f.trim()) : [];

  return {
    title: isNonEmptyString(parsed.title) ? parsed.title.trim() : 'Learning Adventure',
    welcomeDialogue: isNonEmptyString(parsed.welcomeDialogue) ? parsed.welcomeDialogue.trim() : "Hi! I'm Nero. Let's learn something fun together!",
    completionDialogue: isNonEmptyString(parsed.completionDialogue) ? parsed.completionDialogue.trim() : 'Great watching! Let\'s see what you remember.',
    questions,
    funFacts
  };
}

/**
 * Generates the Nero dialogue + questions + fun fact for the CURATED-VIDEO
 * flow (no Veo call involved). Throws on hard failure so the caller can mark
 * the lesson 'failed' with a friendly message instead of showing something broken.
 */
export async function generateCuratedLessonPlan({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts = [], videoTitle }) {
  const prompt = buildCuratedPlanPrompt({ age, ageGroup, levelLabel, categoryName, learningObjective, weakConcepts, videoTitle });
  const raw = await callGeminiText(prompt);
  const cleaned = stripFences(raw);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const error = new Error('AI lesson plan response was not valid JSON.');
    error.status = 502;
    throw error;
  }

  const plan = validateAndNormalizeCuratedPlan(parsed);
  if (!plan) {
    const error = new Error('AI lesson plan response did not contain any usable questions.');
    error.status = 502;
    throw error;
  }

  return plan;
}
