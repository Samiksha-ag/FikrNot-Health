import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthShell from '../components/AuthShell';
import DemoLogin from '../components/DemoLogin';
import FormField from '../components/FormField';
import PasswordField from '../components/PasswordField';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import { btn } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { getErrorMessage, getFieldErrors } from '../api/client';

export default function Login() {
  const { user, login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const goTo = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // A demo login goes to that role's main screen, not to the page that sent us here
  const [demoTarget, setDemoTarget] = useState(null);

  // Already logged in? No need to see this page
  if (user) return <Navigate to={demoTarget || goTo} replace />;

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
      await login(form.identifier, form.password);
      navigate(goTo, { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setMessage(getErrorMessage(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      {/* One click into any role, for interviewers and testers (hidden when DEMO_LOGIN is off) */}
      <DemoLogin onStart={setDemoTarget} />

      <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/20 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t('auth.login.title')}</h1>
        <p className="mt-1.5 text-slate-500 dark:text-slate-400">{t('auth.login.subtitle')}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <FormField
            id="identifier"
            label={t('auth.identifier')}
            type="text"
            autoComplete="username"
            placeholder={t('auth.identifierPlaceholder')}
            value={form.identifier}
            onChange={handleChange}
            error={errors.identifier}
            required
          />
          <PasswordField
            id="password"
            label={t('auth.password')}
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          <div className="-mt-2 text-right">
            <Link
              to="/forgot-password"
              state={{ identifier: form.identifier }}
              className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {t('auth.login.forgot')}
            </Link>
          </div>

          <Alert>{message}</Alert>

          <button type="submit" disabled={submitting} className={`${btn.primary} ${btn.md} w-full`}>
            {submitting && <Spinner className="h-5 w-5" />}
            {submitting ? t('common.pleaseWait') : t('auth.login.button')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('auth.login.noAccount')}{' '}
          <Link to="/signup" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            {t('auth.login.createAccount')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
