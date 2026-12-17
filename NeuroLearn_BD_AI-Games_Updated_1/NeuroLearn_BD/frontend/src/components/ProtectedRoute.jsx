import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user?.role)) {
    if (user?.role === 'Teacher') return <Navigate to="/teacher" replace />;
    if (user?.role === 'Admin') return <Navigate to="/admin" replace />;
    return <Navigate to="/parent" replace />;
  }

  return <Outlet />;
}