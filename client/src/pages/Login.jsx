import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import FormField from '../components/FormField';
import Bilingual from '../components/Bilingual';
import useAuth from '../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../api/client';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const goTo = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? No need to see this page
  if (user) return <Navigate to={goTo} replace />;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setErrors({});
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      navigate(goTo, { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setMessage(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h1 className="mb-5 text-2xl font-bold">
        <Bilingual en="Login" hi="लॉग इन करें" />
      </h1>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField
          id="email"
          en="Email"
          hi="ईमेल"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          required
        />
        <FormField
          id="password"
          en="Password"
          hi="पासवर्ड"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        {message && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 font-medium text-red-700">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-14 rounded-2xl bg-emerald-700 text-lg font-semibold text-white disabled:opacity-60"
        >
          {submitting ? 'Please wait… / रुकिए…' : 'Login / लॉग इन'}
        </button>
      </form>

      <p className="mt-5 text-center text-slate-600">
        New here?{' '}
        <Link to="/signup" className="font-semibold text-emerald-700 underline">
          Create account / नया अकाउंट
        </Link>
      </p>
    </div>
  );
}
