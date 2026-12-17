import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register(form);
      navigate('/parent');
    } catch (registerError) {
      setError(registerError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout container">
      <div className="surface surface-pad auth-card animate-in">
        <div className="auth-header">
          <span className="eyebrow">Parent registration</span>
          <h1>Create your NeuroLearn BD account</h1>
          <p className="helper">After registration, you can create child profiles and start learning sessions.</p>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="name">Parent name</label>
            <input id="name" type="text" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          </div>

          {error && <div className="quiz-feedback" style={{ background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)' }}>{error}</div>}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="helper" style={{ marginTop: '1rem' }}>
          Already have an account? <Link to="/login" className="nav-chip">Login</Link>
        </p>
      </div>
    </div>
  );
}
