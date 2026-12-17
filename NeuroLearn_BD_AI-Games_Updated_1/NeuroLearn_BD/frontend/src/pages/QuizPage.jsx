import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import { api, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function QuizPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());

  // AI Voice Learning: read the question aloud and let the child speak an answer instead of typing/tapping.
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const recognitionRef = useRef(null);
  const speechSupported = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // AI Bangla/English Tutor: re-explain the current question's explanation in the chosen language.
  const [tutorLanguage, setTutorLanguage] = useState('English');
  const [tutorText, setTutorText] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);

  // AI Question Variation: show the same concept in a different, freshly-generated way.
  const [variationText, setVariationText] = useState('');
  const [variationLoading, setVariationLoading] = useState(false);

  const reviewRef = useRef([]);

  useEffect(() => {
    const stored = sessionStorage.getItem(
      `neurolearn-session-${sessionId}`
    );

    if (stored) {
      setSession(JSON.parse(stored));
    }
  }, [sessionId]);

  useEffect(() => {
    setStartedAt(Date.now());
    // Reset feedback/explanation whenever we move to a new question. Without this, the
    // PREVIOUS question's feedback text stayed set in state after `setCurrentIndex` ran below,
    // so the moment the next question rendered, `feedback && currentQuestion.explanation` was
    // already true for the NEW (unanswered) question - showing its explanation immediately,
    // before the child had even picked an answer.
    setFeedback('');
    setVoiceHint('');
    setTutorText('');
    setVariationText('');
  }, [currentIndex]);

  const questions = session?.questions || [];
  const currentQuestion = questions[currentIndex];

  const progress = useMemo(
    () =>
      questions.length
        ? (currentIndex / questions.length) * 100
        : 0,
    [currentIndex, questions.length]
  );

  if (!session || !currentQuestion) {
    return (
      <div className="surface surface-pad">
        Loading quiz session...
      </div>
    );
  }

  // AI Voice Learning: read the current question and its options out loud.
  const speakQuestion = () => {
    if (!ttsSupported || !currentQuestion) return;
    const optionsText = (currentQuestion.options || [])
      .map((o) => o.optionText)
      .join(', ');
    const utterance = new window.SpeechSynthesisUtterance(
      `${currentQuestion.questionText}. Options: ${optionsText}`
    );
    utterance.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  // AI Voice Learning: let the child speak an answer, matched against the option list.
  const startVoiceAnswer = () => {
    if (!speechSupported || !currentQuestion) return;
    const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 3;
    recognitionRef.current = recognition;
    setListening(true);
    setVoiceHint('Listening... say your answer!');

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript.trim().toLowerCase();
      const match = (currentQuestion.options || []).find(
        (o) => o.optionText.toLowerCase() === spoken ||
          o.optionText.toLowerCase().includes(spoken) ||
          spoken.includes(o.optionText.toLowerCase())
      );
      if (match) {
        setSelectedOptionId(String(match.id));
        setVoiceHint(`Heard: "${spoken}" — selected "${match.optionText}". Checking answer...`);
        // Auto-submit: no need to tap "Check Answer" after speaking.
        submitCurrentAnswer(match.id);
      } else {
        setVoiceHint(`Heard: "${spoken}" — please tap the closest option.`);
      }
    };
    recognition.onerror = () => {
      setVoiceHint("Sorry, I couldn't hear that clearly. Please try again or tap an option.");
    };
    recognition.onend = () => setListening(false);

    recognition.start();
  };

  // AI Bangla/English Tutor: ask the AI to re-explain the current explanation in the chosen language.
  const requestTutorExplain = async (language) => {
    if (!currentQuestion) return;
    setTutorLanguage(language);
    setTutorLoading(true);
    try {
      const res = await api.tutorExplain(
        {
          questionText: currentQuestion.questionText,
          explanation: currentQuestion.explanation || feedback,
          language
        },
        token
      );
      setTutorText(res.explanation);
    } catch (e) {
      setTutorText('');
    } finally {
      setTutorLoading(false);
    }
  };

  // AI Question Variation: ask the AI to show the same concept a different way.
  const requestVariation = async () => {
    if (!currentQuestion) return;
    setVariationLoading(true);
    try {
      const res = await api.getQuestionVariation(
        {
          questionText: currentQuestion.questionText,
          categoryName: session?.session?.categoryName || '',
          ageGroup: session?.ageGroup || '5-8'
        },
        token
      );
      setVariationText(res.variation);
    } catch (e) {
      setVariationText('');
    } finally {
      setVariationLoading(false);
    }
  };

  const submitCurrentAnswer = async (overrideOptionId) => {
    // overrideOptionId is used by voice answers (state updates are async, so we
    // pass the matched option directly instead of waiting for selectedOptionId).
    const chosenOptionId =
      overrideOptionId !== undefined && overrideOptionId !== null
        ? String(overrideOptionId)
        : selectedOptionId;

    if (!chosenOptionId) {
      setFeedback('Please choose one answer.');
      return;
    }

    if (busy) return;

    setBusy(true);

    try {
      const responseTimeMs = Date.now() - startedAt;

      const response = await api.submitAnswer(
        sessionId,
        {
          questionId: currentQuestion.id,
          selectedOptionId: chosenOptionId,
          responseTimeMs
        },
        token
      );

      const pickedOption = currentQuestion.options.find(
        (o) =>
          String(o.id) === String(chosenOptionId)
      );

      reviewRef.current.push({
        questionText: currentQuestion.questionText,
        imageUrl: currentQuestion.imageUrl,
        selectedOptionText: pickedOption
          ? pickedOption.optionText
          : 'No answer',
        correctAnswerText: response.correctAnswer,
        isCorrect: response.correct
      });

      setFeedback(response.feedback);
      setSelectedOptionId('');

      if (currentIndex === questions.length - 1) {
        const result = await api.completeSession(
          sessionId,
          token
        );

        sessionStorage.setItem(
          `neurolearn-result-${sessionId}`,
          JSON.stringify(result)
        );

        sessionStorage.setItem(
          `neurolearn-review-${sessionId}`,
          JSON.stringify(reviewRef.current)
        );

        sessionStorage.setItem(
          `neurolearn-stickers-${sessionId}`,
          JSON.stringify(
            result.rewardBundle?.stickersEarned || []
          )
        );

        navigate(`/celebrate/${sessionId}`);
        return;
      }

      setTimeout(() => {
        setCurrentIndex((value) => value + 1);
      }, 650);
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="quiz-wrap">
      <section className="surface surface-pad animate-in">
        <div className="quiz-topline">
          <SectionTitle
            eyebrow="Learning session"
            title={session.session.categoryName}
            description={`Question ${
              currentIndex + 1
            } of ${questions.length} | ${
              session.session.levelLabel
            }`}
          />

          <div className="tag">
            5-question session
          </div>
        </div>

        <ProgressBar value={progress} />
      </section>

      <section className="dashboard-grid two">
        <div className="surface surface-pad animate-in">
          <div className="quiz-visual">
            {currentQuestion.imageUrl ? (
              <img
                src={resolveAssetUrl(
                  currentQuestion.imageUrl
                )}
                alt="question visual"
                style={{
                  maxWidth: '100%',
                  borderRadius: 8
                }}
              />
            ) : (
              <span style={{ fontSize: '3.5rem' }}>
                ?
              </span>
            )}
          </div>
        </div>

        <div className="surface surface-pad animate-in">
          <div
            className="quiz-card card-pad"
            style={{
              padding: 0,
              background: 'transparent',
              boxShadow: 'none',
              border: 'none'
            }}
          >
            <span className="eyebrow">
              Friendly question
            </span>

            <h2 style={{ marginTop: '0.5rem' }}>
              {currentQuestion.questionText}
            </h2>

            {/* AI Voice Learning controls */}
            <div className="hero-actions" style={{ marginTop: '0.6rem', flexWrap: 'wrap' }}>
              {ttsSupported && (
                <button type="button" className="btn btn-secondary" onClick={speakQuestion}>
                  🔊 Read Aloud
                </button>
              )}
              {speechSupported && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={startVoiceAnswer}
                  disabled={listening}
                >
                  {listening ? '🎤 Listening...' : '🎤 Speak Answer'}
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={requestVariation} disabled={variationLoading}>
                {variationLoading ? '🔄 Thinking...' : '🔄 Show Different Way'}
              </button>
            </div>
            {voiceHint && (
              <p className="helper" style={{ marginTop: '0.3rem' }}>{voiceHint}</p>
            )}
            {variationText && (
              <div className="quiz-feedback" style={{ marginTop: '0.5rem' }}>
                <strong>Same idea, another way:</strong> {variationText}
              </div>
            )}

            {/* Explanation will appear only after feedback */}
            {feedback &&
              currentQuestion.explanation && (
                <p
                  className="helper"
                  style={{ marginTop: '0.45rem' }}
                >
                  {currentQuestion.explanation}
                </p>
              )}

            {/* AI Bangla/English Tutor: explain again in the chosen language, once feedback is shown */}
            {feedback && (
              <div style={{ marginTop: '0.5rem' }}>
                <div className="hero-actions" style={{ flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-neutral"
                    onClick={() => requestTutorExplain('English')}
                    disabled={tutorLoading}
                  >
                    🌐 Explain in English
                  </button>
                  <button
                    type="button"
                    className="btn btn-neutral"
                    onClick={() => requestTutorExplain('Bangla')}
                    disabled={tutorLoading}
                  >
                    🌐 বাংলায় বুঝিয়ে দাও
                  </button>
                </div>
                {tutorLoading && <p className="helper">Mimi is translating...</p>}
                {tutorText && (
                  <p className="helper" style={{ marginTop: '0.4rem' }}>
                    <strong>{tutorLanguage}:</strong> {tutorText}
                  </p>
                )}
              </div>
            )}

            <div
              className="section-grid two"
              style={{ marginTop: '1rem' }}
            >
              {currentQuestion.options.map(
                (option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`option-card ${
                      String(selectedOptionId) ===
                      String(option.id)
                        ? 'selected'
                        : ''
                    }`}
                    onClick={() =>
                      setSelectedOptionId(
                        String(option.id)
                      )
                    }
                  >
                    <strong>
                      {option.optionText}
                    </strong>

                    <span className="helper">
                      Tap to answer
                    </span>
                  </button>
                )
              )}
            </div>

            {feedback && (
              <div
                className="quiz-feedback"
                style={{ marginTop: '1rem' }}
              >
                {feedback}
              </div>
            )}

            <div
              className="hero-actions"
              style={{ marginTop: '1rem' }}
            >
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => submitCurrentAnswer()}
                disabled={busy}
              >
                {currentIndex ===
                questions.length - 1
                  ? 'Finish Session'
                  : 'Check Answer'}
              </button>

              <button
                className="btn btn-neutral"
                type="button"
                onClick={() => navigate('/learn')}
              >
                Exit Session
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}