import { generateQuiz, aiStatus, askLearningAssistant, generateParentInsight, explainInLanguage, generateQuestionVariation } from '../services/aiFeatureService.js';
import { getOrCreateDailyFact, getGamificationSummary, getStoryStatus, createRoom, joinRoom, getRoom, startRoom, submitRoom } from '../services/aiGamificationService.js';
import { getChildProfile } from '../services/neurolearnService.js';
import { query } from '../config/db.js';

export async function status(req,res,next){ try { res.json(aiStatus()); } catch(e){next(e);} }
export async function aiQuiz(req,res,next){ try { const { categoryName='General Knowledge', ageGroup='5-8', count=5 }=req.body||{}; res.json({ questions: await generateQuiz({categoryName,ageGroup,count:Number(count)}) }); } catch(e){next(e);} }
export async function funFact(req,res,next){ try { res.json(await getOrCreateDailyFact(req.params.childId)); } catch(e){next(e);} }
export async function story(req,res,next){ try { res.json(await getStoryStatus(req.params.childId)); } catch(e){next(e);} }
export async function gamification(req,res,next){ try { res.json(await getGamificationSummary(req.params.childId)); } catch(e){next(e);} }
export async function createMultiplayer(req,res,next){ try { res.status(201).json(await createRoom(Number(req.body.childId), Number(req.body.categoryId))); } catch(e){next(e);} }
export async function joinMultiplayer(req,res,next){ try { res.json(await joinRoom(req.body.roomCode, Number(req.body.childId))); } catch(e){next(e);} }
export async function room(req,res,next){ try { res.json(await getRoom(Number(req.params.id))); } catch(e){next(e);} }
export async function startMultiplayer(req,res,next){ try { res.json(await startRoom(Number(req.params.id))); } catch(e){next(e);} }
export async function submitMultiplayer(req,res,next){ try { res.json(await submitRoom(Number(req.params.id), Number(req.body.childId), Number(req.body.correctAnswers), Number(req.body.elapsedMs))); } catch(e){next(e);} }

// AI Learning Assistant: child asks a simple educational question, Mimi answers safely.
export async function assistantAsk(req,res,next){
  try {
    const { childId, question } = req.body || {};
    let childName = 'friend', age = 6;
    if (childId) {
      const child = await getChildProfile(Number(childId)).catch(() => null);
      if (child) { childName = child.name || childName; age = child.age || age; }
    }
    res.json(await askLearningAssistant({ childName, age, question }));
  } catch(e){ next(e); }
}

// AI Parent Insights: turns a child's progress stats into a friendly, understandable note.
export async function parentInsight(req,res,next){
  try {
    const childId = Number(req.params.childId);
    const child = await getChildProfile(childId);
    if (!child) return res.status(404).json({ message: 'Child not found.' });
    const progressRows = await query(
      `SELECT p.average_score, c.name AS category_name FROM progress p LEFT JOIN categories c ON c.id = p.category_id WHERE p.child_id = ? ORDER BY p.average_score DESC`,
      [childId]
    );
    const progress = progressRows.map((p) => ({ categoryName: p.category_name || 'General practice', averageScore: Number(p.average_score || 0) }));
    const strongAreas = progress.filter((p) => p.averageScore >= 70);
    const needsPractice = progress.filter((p) => p.averageScore < 70);
    const averageScore = progress.length ? progress.reduce((sum, p) => sum + p.averageScore, 0) / progress.length : 0;
    res.json(await generateParentInsight({ childName: child.name, strongAreas, needsPractice, averageScore }));
  } catch(e){ next(e); }
}

// AI Bangla/English Tutor: explains a question's explanation in the requested language.
export async function tutorExplain(req,res,next){
  try {
    const { questionText, explanation, language } = req.body || {};
    res.json(await explainInLanguage({ questionText, explanation, language }));
  } catch(e){ next(e); }
}

// AI Question Variation: generates a different version of the same question/concept.
export async function questionVariation(req,res,next){
  try {
    const { questionText, categoryName, ageGroup } = req.body || {};
    res.json(await generateQuestionVariation({ questionText, categoryName, ageGroup }));
  } catch(e){ next(e); }
}
