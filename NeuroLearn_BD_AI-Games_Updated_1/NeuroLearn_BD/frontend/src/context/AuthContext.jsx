import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

function readStoredAuth() {
  const storedUser = localStorage.getItem('neurolearn_user');
  const storedToken = localStorage.getItem('neurolearn_token');

  return {
    user: storedUser ? JSON.parse(storedUser) : null,
    token: storedToken || ''
  };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  useEffect(() => {
    if (auth.user && auth.token) {
      localStorage.setItem('neurolearn_user', JSON.stringify(auth.user));
      localStorage.setItem('neurolearn_token', auth.token);
    } else {
      localStorage.removeItem('neurolearn_user');
      localStorage.removeItem('neurolearn_token');
    }
  }, [auth]);

  const login = async (payload) => {
    const response = await api.login(payload);
    setAuth({ user: response.user, token: response.token });
    return response.user;
  };

  const register = async (payload) => {
    const response = await api.register(payload);
    setAuth({ user: response.user, token: response.token });
    return response.user;
  };

  const logout = async () => {
    try {
      if (auth.token) {
        await api.logout(auth.token);
      }
    } finally {
      setAuth({ user: null, token: '' });
    }
  };

  const value = {
    user: auth.user,
    token: auth.token,
    isAuthenticated: Boolean(auth.user && auth.token),
    login,
    register,
    logout,
    setAuth
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}