import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LearningPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [children, setChildren] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [aiMode, setAiMode] = useState(true);

  useEffect(() => {
    Promise.all([api.getChildren(token), api.getCatalog(token)])
      .then(([childrenResponse, catalogResponse]) => {
        setChildren(childrenResponse.children || []);
        setCategories(catalogResponse.categories || []);
        if (childrenResponse.children?.[0]) setSelectedChildId(String(childrenResponse.children[0].id));
        if (catalogResponse.categories?.[0]) setSelectedCategoryId(String(catalogResponse.categories[0].id));
      })
      .catch(() => setMessage('Please create a child profile first.'));
  }, [token]);

  const startLearning = async () => {
    setLoading(true);
    setMessage('');
    try {
      const response = await api.startSession(
        { childId: Number(selectedChildId), categoryId: Number(selectedCategoryId), totalQuestions: 5, ai: aiMode },
        token
      );
      if (!response.questions || response.questions.length === 0) {
        setMessage('No questions are available for the selected child/category. Try a different category or add questions in Admin.');
        return;
      }
      sessionStorage.setItem(`neurolearn-session-${response.session.id}`, JSON.stringify(response));
      navigate(`/quiz/${response.session.id}`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="surface surface-pad animate-in">
        <SectionTitle
          eyebrow="Learning hub"
          title="Start a 5-question learning session"
          description="Pick a child and a category. The backend will select age-appropriate questions and avoid immediate repetition."
        />

        <div className="form-grid two">
          <div className="field">
            <label>Child profile</label>
            <select value={selectedChildId} onChange={(event) => setSelectedChildId(event.target.value)}>
              {children.map((child) => <option key={child.id} value={child.id}>{child.name} - Age {child.age}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Category</label>
            <select value={selectedCategoryId} onChange={(event) => setSelectedCategoryId(event.target.value)}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {(category.name || category.title || category.code)} ({category.level_label || category.age_group_code || category.ageGroup || ''})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="hero-actions" style={{ marginTop: '1rem' }}>
          <label className="tag" style={{display:'flex',alignItems:'center',gap:'.4rem'}}><input type="checkbox" checked={aiMode} onChange={(e)=>setAiMode(e.target.checked)} /> AI Quiz</label>
          <button className="btn btn-primary" type="button" onClick={startLearning} disabled={loading || !selectedChildId || !selectedCategoryId}>
            {loading ? 'Starting...' : 'Start Session'}
          </button>
          <button className="btn btn-neutral" type="button" onClick={() => navigate('/progress')}>View Progress</button>
          <button className="btn btn-secondary" type="button" onClick={() => navigate('/friends-quiz')}>Time Quiz with Friends</button>
        </div>

        {message && <div className="quiz-feedback" style={{ marginTop: '1rem' }}>{message}</div>}
      </section>

      <section className="surface surface-pad">
        <SectionTitle eyebrow="What happens next" title="Simple workflow" description="Short sessions, friendly feedback, and one clear result screen." />
        <div className="section-grid three">
          <article className="category-card"><span className="tag">Step 1</span><h3>Select a child</h3><p className="helper">The backend reads age and learning history.</p></article>
          <article className="category-card"><span className="tag">Step 2</span><h3>Select a topic</h3><p className="helper">Choose fruits, colors, math, Bangla, or general knowledge.</p></article>
          <article className="category-card"><span className="tag">Step 3</span><h3>Answer five questions</h3><p className="helper">The system gives positive feedback and updates progress after every answer.</p></article>
        </div>
      </section>
    </div>
  );
}
