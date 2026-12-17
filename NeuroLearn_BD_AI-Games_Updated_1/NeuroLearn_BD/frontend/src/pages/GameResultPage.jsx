import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';

export default function GameResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const stored = sessionStorage.getItem(`neurolearn-game-result-${attemptId}`);
    if (stored) {
      setResult(JSON.parse(stored));
    } else {
      navigate('/games');
    }
  }, [attemptId, navigate]);

  if (!result) {
    return <div className="surface surface-pad">Loading result...</div>;
  }

  const { correct, score, correctRounds, totalRounds, isPassing } = result;
  const accuracy = Math.round((correctRounds / totalRounds) * 100);

  return (
    <div className="page-stack">
      <section className={`surface surface-pad animate-in result-banner ${isPassing ? 'good' : 'warn'}`}>
        <SectionTitle
          eyebrow="Game Complete"
          title={isPassing ? '🎉 Excellent Work!' : '👏 Good Try!'}
          description={isPassing ? 'You passed this game! Great job!' : 'Keep practicing to improve your score.'}
        />
      </section>

      <section className="surface surface-pad animate-in">
        <div className="section-grid four">
          <StatCard label="Score" value={`${score}/100`} hint="Total points earned" accent="var(--primary)" />
          <StatCard
            label="Correct Answers"
            value={`${correctRounds}/${totalRounds}`}
            hint="Rounds passed"
            accent="var(--secondary)"
          />
          <StatCard label="Accuracy" value={`${accuracy}%`} hint="Percentage correct" accent="var(--sky)" />
          <StatCard
            label="Status"
            value={isPassing ? 'Passed' : 'Practice More'}
            hint={isPassing ? '60% or above' : 'Need 60% to pass'}
            accent={isPassing ? 'var(--success)' : 'var(--danger)'}
          />
        </div>
      </section>

      <section className="surface surface-pad animate-in">
        <SectionTitle eyebrow="What's Next?" title="Keep Learning" description="Your progress is saved. Try another game or return to the Learning Hub." />

        <div className="hero-actions">
          <Link to="/games" className="btn btn-primary">
            Play Again
          </Link>
          <Link to="/learn" className="btn btn-secondary">
            Back to Learning
          </Link>
          <button type="button" className="btn btn-neutral" onClick={() => navigate('/parent')}>
            Go to Dashboard
          </button>
        </div>
      </section>
    </div>
  );
}
