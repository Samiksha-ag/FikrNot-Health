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
    if (error.response?.status === 401 && !isLoginCall && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

// Turns any Axios error into one simple sentence for the user
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server is taking too long. Please try again.';
  if (error.request && !error.response) return 'Cannot reach the server. Check your internet.';
  return 'Something went wrong. Please try again.';
};

// Turns the server's [{ field, message }] list into { field: message }
export const getFieldErrors = (error) =>
  Object.fromEntries((error.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
