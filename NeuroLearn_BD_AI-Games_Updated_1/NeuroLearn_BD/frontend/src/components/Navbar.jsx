import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="nav-bar">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">N</span>
          <span>NeuroLearn BD</span>
        </Link>

        <nav className="nav-links">
          <Link to="/">Home</Link>
          {isAuthenticated && user?.role === 'Parent' && <Link to="/parent">Parent Dashboard</Link>}
          {isAuthenticated && user?.role === 'Teacher' && <Link to="/teacher">Teacher Dashboard</Link>}
          {isAuthenticated && user?.role === 'Admin' && <Link to="/admin">Admin Dashboard</Link>}
          {isAuthenticated && <Link to="/learn">Learning Hub</Link>}
          {isAuthenticated && <Link to="/games">Games</Link>}
          {isAuthenticated && <Link to="/progress">Progress</Link>}
          {isAuthenticated && <Link to="/ai-hub">AI Buddy</Link>}
          {!isAuthenticated ? (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register" className="nav-chip">Register</Link>
            </>
          ) : (
            <button type="button" onClick={handleLogout}>Logout</button>
          )}
        </nav>
      </div>
    </header>
  );
}
