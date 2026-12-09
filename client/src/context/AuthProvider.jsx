import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';
import AuthContext from './AuthContext';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved, we are "loading" until the server confirms who it belongs to
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // On page load: if we have a saved token, ask the server who we are
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  // The Axios client fires this when the server rejects our token
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  const saveSession = ({ token, user: loggedInUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedInUser);
    return loggedInUser;
  };

  // identifier = mobile number or email
  const login = useCallback(async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    return saveSession(data);
  }, []);

  const signup = useCallback(async (details) => {
    const { data } = await api.post('/auth/signup', details);
    return saveSession(data);
  }, []);

  // One-click demo account (role: patient, doctor, lab or admin). Only demo data is visible.
  const demoLogin = useCallback(async (role) => {
    const { data } = await api.post('/auth/demo-login', { role });
    return saveSession(data);
  }, []);

  // Forgot password: the code from the email + a new password. Logs the person in.
  const resetPassword = useCallback(async (identifier, code, newPassword) => {
    const { data } = await api.post('/auth/password/reset', { identifier, code, newPassword });
    return saveSession(data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Replace the stored user with fresh data from the server (e.g. after OTP verification)
  const updateUser = useCallback((freshUser) => setUser(freshUser), []);

  const value = useMemo(
    () => ({ user, loading, login, signup, demoLogin, resetPassword, logout, updateUser }),
    [user, loading, login, signup, demoLogin, resetPassword, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
