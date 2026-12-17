import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ChildDashboardPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    api.getChildDashboard(id, token).then(setDashboard).catch(() => setDashboard(null));
  }, [id, token]);

  if (!dashboard) {
    return <div className="surface surface-pad">Loading child dashboard...</div>;
  }

  const { child, overview, progress, recentSessions, badges } = dashboard;

  return (
    <div className="page-stack">
      <section className="surface surface-pad animate-in">
        <SectionTitle
          eyebrow="Child dashboard"
          title={`Welcome, ${child.name}!`}
          description="A friendly view of current learning level, strengths, and practice areas."
        />
        <div className="section-grid four">
          <StatCard label="Current Level" value={child.currentLevelLabel || 'Starter'} hint={`Age group ${child.ageGroup}`} />
          <StatCard label="Correct Answers" value={overview.correctAnswers || 0} hint="Keep building confidence" accent="var(--secondary)" />
          <StatCard label="Badges" value={badges.length} hint="Rewards earned" accent="var(--sky)" />
          <StatCard label="Learning Streak" value={`${overview.learningStreak || 0} days`} hint="Consistency helps" accent="var(--primary-deep)" />
        </div>
      </section>

      <section className="dashboard-grid two">
        <div className="surface surface-pad animate-in">
          <SectionTitle eyebrow="Topic progress" title="Strong and practice areas" description="Each row is based on the learner's performance by category." />
          <div className="list-grid">
            {progress.map((item) => (
              <div key={item.id} className="content-card card-pad">
                <div className="label-row">
                  <strong>{item.categoryName}</strong>
                  <span className={`status ${item.averageScore >= 80 ? 'good' : item.averageScore < 60 ? 'bad' : 'warn'}`}>{item.averageScore}%</span>
                </div>
                <ProgressBar value={item.averageScore || 0} />
                <p className="helper">{item.correctAnswers}/{item.totalAttempted} correct | {item.masteryLevel}</p>
              </div>
            ))}
            {!progress.length && <div className="empty-state">No progress yet. Start a learning session to see results.</div>}
          </div>
        </div>

        <div className="surface surface-pad animate-in">
          <SectionTitle eyebrow="Rewards" title="Badges and achievements" description="Small wins keep learning fun and positive." />

          <div className="list-grid">
            <div className="content-card card-pad">
              <div className="label-row"><strong>Stars</strong><span className="tag">{overview.totalStars || 0}</span></div>
              <p className="helper">Earn stars by answering correctly and completing lessons.</p>
            </div>
            <div className="content-card card-pad">
              <div className="label-row"><strong>Coins</strong><span className="tag">{overview.totalCoins || 0}</span></div>
              <p className="helper">Coins can be used later for future learning rewards.</p>
            </div>
            <div className="content-card card-pad">
              <h3>Sticker collection</h3>
              <p className="helper">Every 10 stars unlocks a new free sticker. Premium stickers can be bought with coins.</p>
              <div className="hero-actions" style={{ marginTop: '0.5rem' }}>
                <Link to={`/child/${id}/stickers`} className="btn btn-primary">My Sticker Album</Link>
                <Link to={`/child/${id}/stickers/shop`} className="btn btn-secondary">Sticker Shop</Link>
                <Link to="/games" className="btn btn-secondary">🎮 Play Games</Link>
              </div>
            </div>
            <div className="content-card card-pad">
              <h3>🎬 AI Video Adventure</h3>
              <p className="helper">Watch a short animated lesson made by Nero, just for your current level.</p>
              <div className="hero-actions" style={{ marginTop: '0.5rem' }}>
                <Link to={`/child/${id}/ai-video`} className="btn btn-primary">Start Adventure</Link>
              </div>
            </div>
            <div className="content-card card-pad">
              <h3>Earned badges</h3>
              <div className="pill-row">
                {badges.map((badge) => <span key={badge.id} className="pill">{badge.title}</span>)}
                {!badges.length && <span className="helper">No badges yet. One lesson at a time.</span>}
              </div>
            </div>
            <div className="content-card card-pad">
              <h3>Recent sessions</h3>
              <div className="list-grid">
                {recentSessions.map((session) => (
                  <div key={session.id} className="session-card">
                    <div className="label-row"><strong>{session.categoryName}</strong><span className="status good">{session.scorePercent || 0}%</span></div>
                    <p className="helper">{session.correctAnswers}/{session.totalQuestions} correct</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
