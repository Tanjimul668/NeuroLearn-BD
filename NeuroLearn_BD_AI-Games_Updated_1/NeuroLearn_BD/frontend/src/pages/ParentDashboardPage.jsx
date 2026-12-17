import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const blankChild = {
  name: '',
  dateOfBirth: '',
  gender: '',
  preferredLanguage: 'English',
  learningInterests: ''
};

export default function ParentDashboardPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [rewards, setRewards] = useState(null);
  const [redeemMessage, setRedeemMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(blankChild);
  const [message, setMessage] = useState('');
  const [aiInsight, setAiInsight] = useState('');
  const [insightLoading, setInsightLoading] = useState(false);

  const selectedChild = useMemo(() => children.find((child) => String(child.id) === String(selectedChildId)), [children, selectedChildId]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const response = await api.getChildren(token);
        setChildren(response.children || []);
        const activeChild = response.children?.[0];
        if (activeChild) {
          setSelectedChildId(String(activeChild.id));
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token]);

  useEffect(() => {
    const loadDashboard = async () => {
      if (!selectedChildId) return;
      localStorage.setItem('neurolearn_active_child_id', String(selectedChildId));
      const response = await api.getParentDashboard(selectedChildId, token);
      setDashboard(response);
      setAlerts(response.alerts || []);
      const rewardsResponse = await api.getRewards(selectedChildId, token);
      setRewards(rewardsResponse);

      setInsightLoading(true);
      api.getParentInsight(selectedChildId, token)
        .then((res) => setAiInsight(res.insight || ''))
        .catch(() => setAiInsight(''))
        .finally(() => setInsightLoading(false));
    };

    loadDashboard().catch(() => setDashboard(null));
  }, [selectedChildId, token]);

  const handleRedeem = async (itemCode) => {
    setRedeemMessage('');
    try {
      const updated = await api.redeemReward(selectedChildId, itemCode, token);
      setRewards(updated);
      const item = (updated.coinShopItems || []).find((entry) => entry.code === itemCode);
      setRedeemMessage(`Redeemed "${item?.title}"! Please give this reward to your child.`);
    } catch (error) {
      setRedeemMessage(error.message);
    }
  };

  const handleChildCreate = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      const response = await api.createChild(form, token);
      setMessage(`Child profile created for ${response.child.name}.`);
      setForm(blankChild);
      const refreshed = await api.getChildren(token);
      setChildren(refreshed.children || []);
      setSelectedChildId(String(response.child.id));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const statValues = dashboard?.overview || {};

  return (
    <div className="page-stack">
      <section className="surface surface-pad animate-in">
        <SectionTitle
          eyebrow="Parent dashboard"
          title={`Welcome, ${user?.name || 'Parent'}!`}
          description="Monitor progress, add child profiles, and keep learning sessions short and positive."
          action={<Link className="btn btn-secondary" to="/learn">Start Learning</Link>}
        />

        <div className="section-grid four">
          <StatCard label="Average Score" value={`${statValues.averageScore || 0}%`} hint="Across learning categories" />
          <StatCard label="Total Questions" value={statValues.totalQuestionsAttempted || 0} hint="Answered so far" accent="var(--secondary)" />
          <StatCard label="Stars Earned" value={statValues.totalStars || 0} hint="Child rewards" accent="var(--sky)" />
          <StatCard label="Learning Streak" value={`${statValues.learningStreak || 0} days`} hint="Consistency matters" accent="var(--primary-deep)" />
          <StatCard label="Points" value={statValues.points || 0} hint={`Rank ${statValues.rankPosition || 1}`} accent="var(--secondary)" />
        </div>
      </section>

      <section className="dashboard-grid two">
        <div className="surface surface-pad animate-in">
          <SectionTitle
            eyebrow="Child profiles"
            title="Manage children"
            description="Create one or more profiles and switch between them for different learning journeys."
          />

          {loading ? (
            <div className="empty-state">Loading children...</div>
          ) : (
            <div className="list-grid" style={{ marginBottom: '1rem' }}>
              {children.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  className={`student-card ${String(child.id) === String(selectedChildId) ? 'option-card selected' : ''}`}
                  onClick={() => setSelectedChildId(String(child.id))}
                >
                  <div className="label-row">
                    <strong>{child.name}</strong>
                    <span className="tag">Age {child.age}</span>
                  </div>
                  <p className="helper">{child.ageGroup} | {child.preferredLanguage} | {child.currentLevelLabel || 'Starter'}</p>
                  <ProgressBar value={child.totalStars ? Math.min(100, child.totalStars) : 20} />
                </button>
              ))}

              {!children.length && <div className="empty-state">No child profiles yet. Create the first one below.</div>}
            </div>
          )}

          <form className="form-grid" onSubmit={handleChildCreate}>
            <div className="form-grid two">
              <div className="field">
                <label htmlFor="child-name">Child name</label>
                <input id="child-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="child-dob">Date of birth</label>
                <input id="child-dob" type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} required />
              </div>
            </div>

            <div className="form-grid two">
              <div className="field">
                <label htmlFor="child-language">Preferred language</label>
                <select id="child-language" value={form.preferredLanguage} onChange={(event) => setForm({ ...form, preferredLanguage: event.target.value })}>
                  <option>English</option>
                  <option>Bangla</option>
                  <option>Bilingual</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="child-gender">Gender</label>
                <select id="child-gender" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
                  <option value="">Optional</option>
                  <option>Girl</option>
                  <option>Boy</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="interests">Learning interests</label>
              <textarea id="interests" value={form.learningInterests} onChange={(event) => setForm({ ...form, learningInterests: event.target.value })} placeholder="Fruits, animals, colors, counting, Bangla words..." />
            </div>

            <button className="btn btn-primary" type="submit">Create Child Profile</button>
            {message && <div className="quiz-feedback">{message}</div>}
          </form>
        </div>

        <div className="surface surface-pad animate-in">
          <SectionTitle
            eyebrow="Learning snapshot"
            title={selectedChild ? `${selectedChild.name}'s progress` : 'Select a child'}
            description="Strong areas, practice areas, and gentle support alerts for parents."
          />

          {dashboard ? (
            <div className="list-grid">
              <div className="content-card card-pad">
                <div className="label-row"><strong>Average score</strong><span className="status good">{statValues.averageScore || 0}%</span></div>
                <ProgressBar value={statValues.averageScore || 0} />
              </div>

              <div className="content-card card-pad">
                <h3>🤖 AI Parent Insight</h3>
                <p className="helper">{insightLoading ? 'Mimi is thinking about your child\'s progress...' : (aiInsight || 'Complete a few sessions to unlock a personalized insight here.')}</p>
              </div>

              <div className="content-card card-pad">
                <h3>Strong areas</h3>
                <div className="pill-row">
                  {(dashboard.strongAreas || []).map((item) => <span key={item.id} className="pill">{item.categoryName} {item.averageScore}%</span>)}
                  {!dashboard.strongAreas?.length && <span className="helper">No strong areas yet. Keep practicing.</span>}
                </div>
              </div>

              <div className="content-card card-pad">
                <h3>Areas needing more practice</h3>
                <div className="pill-row">
                  {(dashboard.needsPractice || []).map((item) => <span key={item.id} className="status warn">{item.categoryName} {item.averageScore}%</span>)}
                  {!dashboard.needsPractice?.length && <span className="helper">Everything looks steady right now.</span>}
                </div>
              </div>

              <div className="content-card card-pad">
                <h3>Recent learning sessions</h3>
                <div className="list-grid">
                  {(dashboard.recentSessions || []).map((session) => (
                    <div key={session.id} className="session-card">
                      <div className="label-row">
                        <strong>{session.categoryName}</strong>
                        <span className="status good">{session.scorePercent || 0}%</span>
                      </div>
                      <p className="helper">{session.correctAnswers}/{session.totalQuestions} correct</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="content-card card-pad">
                <h3>Learning-support alerts</h3>
                <div className="list-grid">
                  {(alerts || []).map((alert) => (
                    <div key={alert.id} className="alert-card">
                      <span className={`status ${alert.severity === 'high' ? 'bad' : 'warn'}`}>{alert.severity}</span>
                      <p>{alert.message}</p>
                    </div>
                  ))}
                  {!alerts.length && <div className="empty-state">No support alerts yet.</div>}
                </div>
              </div>

              {rewards && (
                <div className="content-card card-pad">
                  <h3>Star milestones (gifts)</h3>
                  <p className="helper">Automatically unlocks as your child earns more stars. Give the gift in real life when a milestone lights up.</p>
                  <div className="pill-row" style={{ marginTop: '0.6rem' }}>
                    {rewards.starMilestones.map((m) => (
                      <span key={m.code} className={`status ${m.unlocked ? 'good' : 'warn'}`}>
                        {m.unlocked ? '✅' : '🔒'} {m.stars}⭐ {m.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {rewards && (
                <div className="content-card card-pad">
                  <h3>Coin shop</h3>
                  <p className="helper">Your child has <strong>{rewards.totalCoins} coins</strong>. Spend them here for a real-world reward you give them.</p>
                  <div className="list-grid" style={{ marginTop: '0.6rem' }}>
                    {rewards.coinShopItems.map((item) => (
                      <div key={item.code} className="session-card">
                        <div className="label-row">
                          <strong>{item.title}</strong>
                          <span className="tag">{item.cost} coins</span>
                        </div>
                        <p className="helper">{item.description}</p>
                        <button
                          className="btn btn-primary"
                          type="button"
                          disabled={!item.affordable}
                          onClick={() => handleRedeem(item.code)}
                          style={{ marginTop: '0.5rem' }}
                        >
                          {item.affordable ? 'Redeem' : 'Not enough coins'}
                        </button>
                      </div>
                    ))}
                  </div>
                  {redeemMessage && <div className="quiz-feedback" style={{ marginTop: '0.8rem' }}>{redeemMessage}</div>}

                  {rewards.redemptionHistory.length > 0 && (
                    <>
                      <h3 style={{ marginTop: '1rem' }}>Rewards you still owe</h3>
                      <div className="list-grid">
                        {rewards.redemptionHistory.map((entry) => (
                          <p key={entry.id} className="helper" style={{ margin: 0 }}>
                            {new Date(entry.redeemedAt).toLocaleDateString()} — {entry.itemTitle} ({entry.costCoins} coins)
                          </p>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="content-card card-pad">
                <h3>Next step</h3>
                <p className="helper">Use the learning hub to start a new 5-question session for the selected child.</p>
                <div style={{ marginTop: '0.8rem' }}>
                  <Link to="/learn" className="btn btn-primary">Go to Learning Hub</Link>
                  <Link to={`/child/${selectedChildId || dashboard.child?.id}`} className="btn btn-neutral" style={{ marginLeft: '0.7rem' }}>Open Child Dashboard</Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state">Select a child to view progress.</div>
          )}
        </div>
      </section>
    </div>
  );
}