import {
  getOrStartLesson,
  getLessonStatus,
  getVideoProgress,
  updateScenePosition,
  submitVideoAnswer,
  completeVideoLesson,
  getParentVideoSummary
} from '../services/videoLearningService.js';

// SECURITY (rule 22 / test D): childId always comes from the URL param, which
// is what every progress/points write below is keyed on — the frontend never
// gets to hand the backend a level, age, or score to trust. The category is
// the only choice the child makes; age/level are always re-read from the DB
// inside videoLearningService via getChildProfile().

export async function startLesson(req, res, next) {
  try {
    const { childId, categoryId } = req.body || {};
    if (!childId || !categoryId) {
      return res.status(400).json({ message: 'childId and categoryId are required.' });
    }
    const lesson = await getOrStartLesson({ childId: Number(childId), categoryId: Number(categoryId) });
    res.status(201).json({ lesson });
  } catch (error) {
    next(error);
  }
}

export async function lessonStatus(req, res, next) {
  try {
    const lesson = await getLessonStatus(Number(req.params.lessonId));
    res.json({ lesson });
  } catch (error) {
    next(error);
  }
}

export async function videoProgress(req, res, next) {
  try {
    const progress = await getVideoProgress(Number(req.params.childId), Number(req.params.lessonId));
    res.json({ progress });
  } catch (error) {
    next(error);
  }
}

export async function updateProgress(req, res, next) {
  try {
    const { sceneNumber, watchedDurationSeconds } = req.body || {};
    const progress = await updateScenePosition(Number(req.params.childId), Number(req.params.lessonId), {
      sceneNumber,
      watchedDurationSeconds
    });
    res.json({ progress });
  } catch (error) {
    next(error);
  }
}

export async function answerQuestion(req, res, next) {
  try {
    const { questionIndex, selectedOption, isFinalChallenge } = req.body || {};
    const result = await submitVideoAnswer(Number(req.params.childId), Number(req.params.lessonId), {
      questionIndex,
      selectedOption,
      isFinalChallenge
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function completeLesson(req, res, next) {
  try {
    const result = await completeVideoLesson(Number(req.params.childId), Number(req.params.lessonId));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function parentSummary(req, res, next) {
  try {
    const summary = await getParentVideoSummary(Number(req.params.childId));
    res.json({ summary });
  } catch (error) {
    next(error);
  }
}
