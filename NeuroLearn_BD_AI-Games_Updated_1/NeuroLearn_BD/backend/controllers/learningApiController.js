import { completeSession, listCategories, listLearningLevels, startLearningSession, submitAnswer } from '../services/neurolearnService.js';

export async function getCatalog(req, res, next) {
  try {
    const [levels, categories] = await Promise.all([listLearningLevels(), listCategories()]);
    res.json({ levels, categories });
  } catch (error) {
    next(error);
  }
}

export async function getLevels(req, res, next) {
  try {
    const levels = await listLearningLevels();
    res.json({ levels });
  } catch (error) {
    next(error);
  }
}

export async function getCategories(req, res, next) {
  try {
    const categories = await listCategories();
    res.json({ categories });
  } catch (error) {
    next(error);
  }
}

export async function startSession(req, res, next) {
  try {
    // Expect body to contain { childId, categoryId, totalQuestions, ... }
    const { childId, ...payload } = req.body || {};
    const result = await startLearningSession(Number(childId), payload);
    // Normalize response shape expected by frontend: { session: { id }, ageGroup, questions }
    // `startLearningSession` returns { session, ageGroup, questions }
    // Return the full `session` object (id, childId, categoryId, categoryName, levelLabel, totalQuestions)
    res.status(201).json({ session: result.session || null, ageGroup: result.ageGroup, questions: result.questions });
  } catch (error) {
    next(error);
  }
}

export async function answerQuestion(req, res, next) {
  try {
    const result = await submitAnswer(Number(req.params.id), req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function completeLearningSession(req, res, next) {
  try {
    const result = await completeSession(Number(req.params.id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}