import { useEffect, useState } from 'react';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProgressPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    const childId = localStorage.getItem('neurolearn_active_child_id');
    if (!childId) {
      // try to pick the first child from parent dashboard if available
      api.getChildren(token)
        .then((res) => {
          const first = res.children?.[0];
          if (first) {
            localStorage.setItem('neurolearn_active_child_id', String(first.id));
            return api.getParentDashboard(first.id, token);
          }
          return Promise.reject(new Error('No child profiles'));
        })
        .then(setDashboard)
        .catch(() => setDashboard(null));
      return;
    }
    api.getParentDashboard(childId, token).then(setDashboard).catch(() => setDashboard(null));
  }, [token]);

  if (!dashboard) {
    return <div className="surface surface-pad">Choose a child from the parent dashboard first.</div>;
  }

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad">
        <SectionTitle eyebrow="Progress page" title={`Detailed progress for ${dashboard.child.name}`} description="Helpful for parent review and academic demonstration." />

        <div className="section-grid four">
          <div className="content-card card-pad">
            <h3>Average score</h3>
            <p className="helper">{dashboard.overview.averageScore || 0}%</p>
            <ProgressBar value={dashboard.overview.averageScore || 0} />
          </div>
          <div className="content-card card-pad">
            <h3>Total Questions</h3>
            <p className="helper">{dashboard.overview.totalQuestionsAttempted || 0} answered so far</p>
          </div>
          <div className="content-card card-pad">
            <h3>Total Stars &amp; Coins</h3>
            <p className="helper">{dashboard.overview.totalStars || 0} stars | {dashboard.overview.totalCoins || 0} coins</p>
          </div>
          <div className="content-card card-pad">
            <h3>Learning Streak</h3>
            <p className="helper">{dashboard.overview.learningStreak || 0} days in a row</p>
          </div>
        </div>

        <div className="section-grid two" style={{ marginTop: '1rem' }}>
          <div className="content-card card-pad">
            <h3>Recent learning-support note</h3>
            <p className="helper">{dashboard.recommendation || 'Start a learning session to see personalized recommendations here.'}</p>
          </div>
          <div className="content-card card-pad">
            <h3>Category breakdown</h3>
            <div className="list-grid">
              {(dashboard.progress || []).map((item) => (
                <div key={item.id} className="label-row">
                  <span>{item.categoryName}</span>
                  <span className={`status ${item.averageScore >= 80 ? 'good' : item.averageScore < 60 ? 'bad' : 'warn'}`}>{item.averageScore}%</span>
                </div>
              ))}
              {!dashboard.progress?.length && <span className="helper">No category data yet.</span>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}