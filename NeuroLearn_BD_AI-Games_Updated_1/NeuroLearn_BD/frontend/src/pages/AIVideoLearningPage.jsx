import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import { api, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Nero-hosted AI video learning adventure. The video itself is a short,
// original, self-hosted animation for the category, served straight from our
// own backend (see backend/data/curatedVideoLibrary.js) — never an embedded
// YouTube/third-party player, so the child can never click through and be
// taken to another platform. Gemini still dynamically writes Nero's
// welcome/completion dialogue, the interactive questions, and the fun fact
// from the child's REAL age/level/category/weak-area data. Generation is a
// single fast Gemini text call now (no Veo, no long wait), so there's no
// polling loop anymore — one request either comes back 'ready' or 'failed'.
export default function AIVideoLearningPage() {
  const { id: childId } = useParams();
  const { token } = useAuth();

  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('welcome'); // welcome -> video -> completionMsg -> question(n) -> funFact -> done
  const [questionStep, setQuestionStep] = useState(0);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getCatalog(token).then((res) => setCategories(res.categories || [])).catch(() => setCategories([]));
  }, [token]);

  async function handleStart(categoryId) {
    setError('');
    setLesson(null);
    setCompletion(null);
    setStage('welcome');
    setQuestionStep(0);
    setAnswerFeedback(null);
    setSelectedCategoryId(categoryId);
    setLoading(true);
    try {
      const res = await api.startAiVideoLesson(childId, categoryId, token);
      setLesson(res.lesson);
      if (res.lesson.status !== 'ready') {
        setError(res.lesson.errorCode === 'QUOTA_EXCEEDED'
          ? 'Video generation is temporarily unavailable. Please try again later.'
          : (res.lesson.error || "Your learning adventure could not be prepared right now. Please try again."));
      }
    } catch (e) {
      setError("Your learning adventure could not be prepared right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function markVideoWatched() {
    const scene = lesson.scenes[0];
    await api.updateAiVideoScene(childId, lesson.id, { sceneNumber: 1, watchedDurationSeconds: scene?.durationSeconds || 0 }, token).catch(() => {});
    setStage('completionMsg');
  }

  function goToFirstQuestion() {
    if (lesson.questions?.length) {
      setStage('question');
      setQuestionStep(0);
    } else if (lesson.funFacts?.length) {
      setStage('funFact');
    } else {
      finishLesson();
    }
  }

  async function handleAnswer(option) {
    if (!lesson) return;
    const isFinalChallenge = questionStep === lesson.questions.length - 1;
    try {
      const result = await api.answerAiVideoQuestion(childId, lesson.id, {
        questionIndex: questionStep,
        selectedOption: option,
        isFinalChallenge
      }, token);
      setAnswerFeedback(result);
    } catch (e) {
      setAnswerFeedback({ correct: false, feedback: "😊 Let's keep going — try the next one!" });
    }
  }

  function continueAfterAnswer() {
    setAnswerFeedback(null);
    if (questionStep + 1 < lesson.questions.length) {
      setQuestionStep((s) => s + 1);
    } else if (lesson.funFacts?.length) {
      setStage('funFact');
    } else {
      finishLesson();
    }
  }

  async function finishLesson() {
    try {
      const result = await api.completeAiVideoLesson(childId, lesson.id, token);
      setCompletion(result);
    } catch (e) {
      setCompletion({ completed: true, message: "🏆 Great job! You completed today's learning adventure!" });
    }
    setStage('done');
  }

  // -------------------------------------------------------------------------
  // Render states
  // -------------------------------------------------------------------------

  if (completion) {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow="AI Video Adventure" title={completion.message} description="Nero is proud of you!" />
          <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
            <div className="pill-row">
              <span className="tag">Score: {completion.scorePercent ?? 0}%</span>
              {completion.starsAwarded !== undefined && <span className="tag">⭐ +{completion.starsAwarded} stars</span>}
              {completion.coinsAwarded !== undefined && <span className="tag">🪙 +{completion.coinsAwarded} coins</span>}
            </div>
          </div>
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => { setLesson(null); setCompletion(null); setSelectedCategoryId(''); }}>
              Choose Another Adventure
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!selectedCategoryId) {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow="AI Video Adventure" title="🎬 Pick a topic with Nero!" description="Watch a fun video and play along with Nero." />
          <div className="section-grid four" style={{ marginTop: '1rem' }}>
            {categories.map((c) => (
              <button key={c.id} type="button" className="btn btn-secondary" onClick={() => handleStart(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow="AI Video Adventure" title="Getting ready..." />
          <div className="content-card card-pad" style={{ marginTop: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '1.1rem' }}>🤖 Nero is preparing your learning adventure...</p>
          </div>
        </section>
      </div>
    );
  }

  if (error || !lesson || lesson.status !== 'ready') {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad quiz-feedback">
          {error || 'Your learning adventure could not be prepared right now. Please try again.'}
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => handleStart(selectedCategoryId)}>Try Again</button>
          </div>
        </section>
      </div>
    );
  }

  const scene = lesson.scenes[0];

  if (stage === 'welcome') {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow={lesson.title} title="🤖 Nero says..." />
          <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '1.1rem' }}>{lesson.welcomeDialogue || scene?.characterDialogue}</p>
          </div>
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => setStage('video')}>Watch the Video</button>
          </div>
        </section>
      </div>
    );
  }

  if (stage === 'video') {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow={lesson.title} title="🎬 Watch and learn!" />
          <div style={{ position: 'relative', paddingTop: '56.25%', marginTop: '1rem', borderRadius: '16px', overflow: 'hidden', background: '#000' }}>
            <video
              key={scene?.videoUrl}
              src={resolveAssetUrl(scene?.videoUrl)}
              title={lesson.title}
              controls
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              playsInline
              autoPlay
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0, background: '#000' }}
            >
              Sorry, your browser can't play this video.
            </video>
          </div>
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={markVideoWatched}>I watched it! Continue ➡️</button>
          </div>
        </section>
      </div>
    );
  }

  if (stage === 'completionMsg') {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow={lesson.title} title="🤖 Nero says..." />
          <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '1.1rem' }}>{lesson.completionDialogue}</p>
          </div>
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={goToFirstQuestion}>Continue</button>
          </div>
        </section>
      </div>
    );
  }

  if (stage === 'question') {
    const q = lesson.questions[questionStep];
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow="❓ Question" title={q.question} />
          {!answerFeedback ? (
            <div className="section-grid two" style={{ marginTop: '1rem' }}>
              {q.options.map((opt) => (
                <button key={opt} type="button" className="btn btn-secondary" onClick={() => handleAnswer(opt)}>{opt}</button>
              ))}
            </div>
          ) : (
            <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
              <p style={{ fontSize: '1.1rem' }}>{answerFeedback.feedback}</p>
              {answerFeedback.starsAwarded > 0 && <p className="tag">⭐ +{answerFeedback.starsAwarded} points</p>}
              <button type="button" className="btn btn-primary" style={{ marginTop: '0.8rem' }} onClick={continueAfterAnswer}>Continue</button>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (stage === 'funFact') {
    return (
      <div className="page-stack animate-in">
        <section className="surface surface-pad">
          <SectionTitle eyebrow="Fun Fact" title="🌍 Did You Know?" />
          <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '1.1rem' }}>{lesson.funFacts[0]}</p>
          </div>
          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={finishLesson}>Continue</button>
          </div>
        </section>
      </div>
    );
  }

  return null;
}
