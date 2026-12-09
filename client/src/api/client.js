import axios from 'axios';

export const TOKEN_KEY = 'fikrnot_token';

// One shared Axios instance for the whole app
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  // Render's free tier can take ~50s to wake up, so allow a long wait
  timeout: 60000,
});

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our token is no longer valid, log out everywhere
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.startsWith('/auth/login');
    if (error.response?.status === 401 && !isLoginCall) {
      const sent = String(error.config?.headers?.Authorization || '').replace(/^Bearer /, '');
      const current = localStorage.getItem(TOKEN_KEY);
      // Only act on the token that was actually refused. A slow request sent with an old token
      // (or with none) must not throw away a new login that happened meanwhile.
      if (current && sent === current) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event('auth:logout'));
      } else if (!current) {
        // No token at all any more (e.g. logged out in another tab): show the logged-out app
        window.dispatchEvent(new Event('auth:logout'));
      }
    }
    return Promise.reject(error);
  }
);

// English fallbacks, used when no translate function is passed in
const DEFAULT_ERRORS = {
  'errors.timeout': 'The server is taking too long. Please try again.',
  'errors.network': 'Cannot reach the server. Check your internet connection.',
  'errors.generic': 'Something went wrong. Please try again.',
};

// Turns any Axios error into one simple sentence for the user.
// Pass `t` from useLanguage() to get connection errors in the chosen language.
export const getErrorMessage = (error, t = (key) => DEFAULT_ERRORS[key]) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return t('errors.timeout');
  if (error.request && !error.response) return t('errors.network');
  return t('errors.generic');
};

// Turns the server's [{ field, message }] list into { field: message }
export const getFieldErrors = (error) =>
  Object.fromEntries((error.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
