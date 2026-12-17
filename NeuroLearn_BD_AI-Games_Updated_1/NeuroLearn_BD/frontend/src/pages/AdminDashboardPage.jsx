import { useEffect, useMemo, useState } from 'react';
import SectionTitle from '../components/SectionTitle';
import StatCard from '../components/StatCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const emptyCategory = { code: '', name: '', description: '', icon: 'sparkles', ageGroup: '3-5', sortOrder: 0 };
const emptyQuestion = {
  id: '',
  categoryId: '',
  levelId: '',
  questionText: '',
  questionImage: '',
  questionAudio: '',
  explanation: '',
  difficulty: 'easy',
  language: 'English',
  options: [
    { optionText: '', optionImage: '', isCorrect: false },
    { optionText: '', optionImage: '', isCorrect: false },
    { optionText: '', optionImage: '', isCorrect: false }
  ]
};

export default function AdminDashboardPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [levels, setLevels] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);

  const stats = useMemo(() => dashboard?.counts || {}, [dashboard]);

  const loadAll = async () => {
    const [dashboardResponse, usersResponse, categoriesResponse, questionsResponse] = await Promise.all([
      api.getAdminDashboard(token),
      api.getAdminUsers(token),
      api.getAdminCategories(token),
      api.getAdminQuestions({}, token)
    ]);

    setDashboard(dashboardResponse);
    setUsers(usersResponse.users || []);
    setCategories(categoriesResponse.categories || []);
    setQuestions(questionsResponse.questions || []);
    const levelsResponse = await api.getLevels(token);
    setLevels(levelsResponse.levels || []);
  };

  useEffect(() => {
    loadAll().catch(() => null);
  }, [token]);

  const submitCategory = async (event) => {
    event.preventDefault();
    if (categoryForm.id) {
      await api.updateAdminCategory(categoryForm.id, categoryForm, token);
    } else {
      await api.createAdminCategory(categoryForm, token);
    }
    setCategoryForm(emptyCategory);
    await loadAll();
  };

  const submitQuestion = async (event) => {
    event.preventDefault();
    if (questionForm.id) {
      await api.updateAdminQuestion(questionForm.id, questionForm, token);
    } else {
      await api.createAdminQuestion(questionForm, token);
    }
    setQuestionForm(emptyQuestion);
    await loadAll();
  };

  const updateQuestionOption = (index, key, value) => {
    const options = questionForm.options.map((option, optionIndex) => (
      optionIndex === index ? { ...option, [key]: key === 'isCorrect' ? value === true || value === 'true' : value } : option
    ));
    setQuestionForm({ ...questionForm, options });
  };

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad">
        <SectionTitle eyebrow="Admin dashboard" title="Manage the learning platform" description="Questions, categories, rewards, and user accounts are controlled here." />
        <div className="section-grid four">
          <StatCard label="Users" value={stats.totalUsers || 0} />
          <StatCard label="Children" value={stats.totalChildren || 0} accent="var(--secondary)" />
          <StatCard label="Questions" value={stats.totalQuestions || 0} accent="var(--sky)" />
          <StatCard label="Sessions" value={stats.totalSessions || 0} accent="var(--primary-deep)" />
        </div>
      </section>

      <section className="dashboard-grid two">
        <div className="surface surface-pad">
          <SectionTitle eyebrow="Categories" title="Manage age groups and categories" description="Add or edit the topic groups used in learning sessions." />
          <form className="form-grid" onSubmit={submitCategory}>
            <div className="form-grid two">
              <div className="field"><label>Code</label><input value={categoryForm.code} onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })} /></div>
              <div className="field"><label>Name</label><input value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} /></div>
            </div>
            <div className="form-grid two">
              <div className="field"><label>Age Group</label><select value={categoryForm.ageGroup} onChange={(e) => setCategoryForm({ ...categoryForm, ageGroup: e.target.value })}><option>2-3</option><option>3-5</option><option>5-8</option></select></div>
              <div className="field"><label>Icon</label><input value={categoryForm.icon} onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })} /></div>
            </div>
            <div className="field"><label>Description</label><textarea value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></div>
            <button className="btn btn-primary" type="submit">{categoryForm.id ? 'Update Category' : 'Add Category'}</button>
          </form>

          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Name</th><th>Age Group</th><th>Questions</th><th>Actions</th></tr></thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>{category.name}</td>
                    <td>{category.ageGroup}</td>
                    <td>{category.questionCount || 0}</td>
                    <td>
                      <div className="auth-links">
                        <button type="button" className="btn btn-neutral" onClick={() => setCategoryForm({ ...categoryForm, ...category, ageGroup: category.ageGroup || '3-5' })}>Edit</button>
                        <button type="button" className="btn btn-danger" onClick={async () => { await api.deleteAdminCategory(category.id, token); await loadAll(); }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface surface-pad">
          <SectionTitle eyebrow="Questions" title="Add or edit question bank" description="Use short, age-appropriate prompts and simple options." />
          <form className="form-grid" onSubmit={submitQuestion}>
            <input type="hidden" value={questionForm.id} />
            <div className="form-grid two">
              <div className="field"><label>Category</label><select value={questionForm.categoryId} onChange={(e) => setQuestionForm({ ...questionForm, categoryId: e.target.value })}><option value="">Select</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
              <div className="field"><label>Level</label><select value={questionForm.levelId} onChange={(e) => setQuestionForm({ ...questionForm, levelId: e.target.value })}><option value="">Select</option>{levels.map((level) => <option key={level.id} value={level.id}>{level.label}</option>)}</select></div>
            </div>
            <div className="field"><label>Question text</label><textarea value={questionForm.questionText} onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })} /></div>
            <div className="form-grid two">
              <div className="field"><label>Difficulty</label><select value={questionForm.difficulty} onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}><option>easy</option><option>medium</option><option>hard</option></select></div>
              <div className="field"><label>Language</label><select value={questionForm.language} onChange={(e) => setQuestionForm({ ...questionForm, language: e.target.value })}><option>English</option><option>Bangla</option></select></div>
            </div>
            <div className="field"><label>Explanation</label><textarea value={questionForm.explanation} onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })} /></div>

            <div className="list-grid">
              {questionForm.options.map((option, index) => (
                <div key={index} className="content-card card-pad">
                  <div className="form-grid two">
                    <div className="field"><label>Option {index + 1}</label><input value={option.optionText} onChange={(e) => updateQuestionOption(index, 'optionText', e.target.value)} /></div>
                    <div className="field"><label>Image URL</label><input value={option.optionImage} onChange={(e) => updateQuestionOption(index, 'optionImage', e.target.value)} /></div>
                  </div>
                  <label className="helper"><input type="checkbox" checked={Boolean(option.isCorrect)} onChange={(e) => updateQuestionOption(index, 'isCorrect', e.target.checked)} style={{ width: 'auto', marginRight: '0.5rem' }} />Correct answer</label>
                </div>
              ))}
            </div>

            <button className="btn btn-primary" type="submit">{questionForm.id ? 'Update Question' : 'Add Question'}</button>
          </form>

          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Question</th><th>Category</th><th>Level</th><th>Actions</th></tr></thead>
              <tbody>
                {questions.map((question) => (
                  <tr key={question.id}>
                    <td>{question.questionText}</td>
                    <td>{question.categoryName}</td>
                    <td>{question.levelLabel}</td>
                    <td>
                      <div className="auth-links">
                        <button type="button" className="btn btn-neutral" onClick={() => setQuestionForm({ ...question, options: question.options.map((option) => ({ optionText: option.optionText, optionImage: option.optionImage || '', isCorrect: Boolean(option.isCorrect) })) })}>Edit</button>
                        <button type="button" className="btn btn-danger" onClick={async () => { await api.deleteAdminQuestion(question.id, token); await loadAll(); }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="surface surface-pad">
        <SectionTitle eyebrow="Platform data" title="Users and summary" description="Useful for academic demonstration and role management." />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{user.role}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}