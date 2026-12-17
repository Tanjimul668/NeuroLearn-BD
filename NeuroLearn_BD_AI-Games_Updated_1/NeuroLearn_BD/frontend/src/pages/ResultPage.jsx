import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import { resolveAssetUrl } from '../services/api';

export default function ResultPage() {
  const { sessionId } = useParams();
  const [result, setResult] = useState(null);
  const [review, setReview] = useState([]);

  useEffect(() => {
    const stored = sessionStorage.getItem(`neurolearn-result-${sessionId}`);
    if (stored) setResult(JSON.parse(stored));

    const storedReview = sessionStorage.getItem(`neurolearn-review-${sessionId}`);
    if (storedReview) setReview(JSON.parse(storedReview));
  }, [sessionId]);

  if (!result) {
    return <div className="surface surface-pad">Loading result...</div>;
  }

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad result-banner">
        <SectionTitle eyebrow="Session result" title={result.resultMessage} description="Every session ends with encouragement, not pressure." />

        <div className="section-grid four">
          <div className="stat-card"><span className="muted">Score</span><strong>{result.score}%</strong></div>
          <div className="stat-card"><span className="muted">Correct</span><strong>{result.correctAnswers}</strong></div>
          <div className="stat-card"><span className="muted">Stars</span><strong>{result.rewardBundle?.stars || 0}</strong></div>
          <div className="stat-card"><span className="muted">Coins</span><strong>{result.rewardBundle?.coins || 0}</strong></div>
        </div>
      </section>

      {review.length > 0 && (
        <section className="surface surface-pad animate-in">
          <SectionTitle
            eyebrow="Review"
            title="Your Questions & Answers"
            description="Go back through every question to see what you got right and what to practice next."
          />

          <div className="list-grid" style={{ marginTop: '1rem' }}>
            {review.map((item, index) => (
              <div
                key={index}
                className="content-card card-pad"
                style={{
                  borderLeft: `4px solid ${item.isCorrect ? '#2f9e44' : '#e03131'}`,
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap'
                }}
              >
                {item.imageUrl && (
                  <img
                    src={resolveAssetUrl(item.imageUrl)}
                    alt="question visual"
                    style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h3 style={{ marginBottom: '0.4rem' }}>
                    Q{index + 1}. {item.questionText}
                  </h3>
                  <p className="helper" style={{ margin: 0 }}>
                    Your answer: <strong>{item.selectedOptionText}</strong>{' '}
                    {item.isCorrect ? '✅' : '❌'}
                  </p>
                  {!item.isCorrect && (
                    <p className="helper" style={{ margin: 0 }}>
                      Correct answer: <strong>{item.correctAnswerText}</strong>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="dashboard-grid two">
        <div className="surface surface-pad">
          <SectionTitle eyebrow="What this means" title="Adaptive next step" description="The next session changes gently based on performance." />
          <div className="list-grid">
            <div className="content-card card-pad">
              <h3>Recommendation</h3>
              <p className="helper">{result.recommendation}</p>
            </div>
            <div className="content-card card-pad">
              <h3>Difficulty direction</h3>
              <p className="helper">Next difficulty: {result.nextDifficulty}</p>
            </div>
            {result.supportWarning && (
              <div className="content-card card-pad">
                <h3>Parent note</h3>
                <p className="helper">{result.supportWarning}</p>
              </div>
            )}
          </div>
        </div>

        <div className="surface surface-pad">
          <SectionTitle eyebrow="Rewards" title="Badges and achievements" description="Simple recognition keeps the child motivated." />
          <div className="pill-row">
            {(result.rewardBundle?.badgeCodes || []).map((badge) => <span key={badge} className="pill">{badge.replace('-', ' ')}</span>)}
            {!result.rewardBundle?.badgeCodes?.length && <span className="helper">Keep practicing to unlock more badges.</span>}
          </div>

          <div className="hero-actions" style={{ marginTop: '1rem' }}>
            <Link to={`/sticker-reveal/${sessionId}`} className="btn btn-primary">See Your Sticker 🎁</Link>
            <Link to="/learn" className="btn btn-secondary">Practice Again</Link>
            <Link to="/parent" className="btn btn-neutral">Back to Parent Dashboard</Link>
          </div>
        </div>
      </section>
    </div>
  );
}