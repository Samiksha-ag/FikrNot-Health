import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';
import AuthContext from './AuthContext';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved, we are "loading" until the server confirms who it belongs to
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  // True when we have a token but could not reach the server to check it (e.g. Render waking
  // up, or no internet). The token is kept: being offline must not log anyone out.
  const [offline, setOffline] = useState(false);

  // Ask the server who the saved token belongs to.
  // Only a 401 (token really invalid) logs out - the Axios client removes the token then.
  const checkSession = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setOffline(false);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      if (error.response?.status === 401) setUser(null);
      else setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // On page load: if we have a saved token, check it
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // The Axios client fires this when the server rejects our token
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  // Login / logout in ANOTHER tab changes the shared token. Follow it here, so this tab never
  // shows one account while its requests go out as another one (or as nobody).
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key !== TOKEN_KEY && e.key !== null) return; // null = storage cleared
      checkSession();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [checkSession]);

  const saveSession = ({ token, user: loggedInUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setOffline(false);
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
    setOffline(false);
    setUser(null);
  }, []);

  // Replace the stored user with fresh data from the server (e.g. after OTP verification)
  const updateUser = useCallback((freshUser) => setUser(freshUser), []);

  const value = useMemo(
    () => ({ user, loading, offline, retrySession: checkSession, login, signup, demoLogin, resetPassword, logout, updateUser }),
    [user, loading, offline, checkSession, login, signup, demoLogin, resetPassword, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
