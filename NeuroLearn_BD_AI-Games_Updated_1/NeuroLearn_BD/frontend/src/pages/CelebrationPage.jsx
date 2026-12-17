import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const CONFETTI_COLORS = ['#f59e0b', '#14b8a6', '#2563eb', '#ec4899', '#22c55e', '#a855f7'];

export default function CelebrationPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate(`/result/${sessionId}`, { replace: true });
    }, 5500);
    return () => clearTimeout(timer);
  }, [navigate, sessionId]);

  const confetti = Array.from({ length: 18 }, (_, i) => ({
    left: `${(i * 53) % 100}%`,
    delay: `${(i % 6) * 0.18}s`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]
  }));

  return (
    <div className="celebration-stage">
      <div className="celebration-confetti" aria-hidden="true">
        {confetti.map((c, i) => (
          <span
            key={i}
            className="celebration-confetti-piece"
            style={{ left: c.left, animationDelay: c.delay, background: c.color }}
          />
        ))}
      </div>

      <div className="celebration-card">
        <div className="celebration-emoji">🎉</div>
        <h1>Congratulations!</h1>
        <p>You've got this!</p>
      </div>

      <button
        type="button"
        className="celebration-skip"
        onClick={() => navigate(`/result/${sessionId}`, { replace: true })}
      >
        Skip
      </button>
    </div>
  );
}