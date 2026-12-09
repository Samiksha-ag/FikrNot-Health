import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import AuthShell from '../components/AuthShell';
import FormField from '../components/FormField';
import PasswordField from '../components/PasswordField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import api, { getErrorMessage, getFieldErrors } from '../api/client';

const RESEND_SECONDS = 60;

// Forgot password, in two steps:
// 1. Mobile number or email -> the server emails a 6-digit code (only to a verified email)
// 2. Code + new password -> password changed, logged in, older sessions logged out
export default function ForgotPassword() {
  const { user, resetPassword } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const [stage, setStage] = useState('ask'); // ask | reset
  const [identifier, setIdentifier] = useState(location.state?.identifier || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Resend countdown: re-render once a second until a new code may be asked for
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const id = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft, now]);

  // Logged in (also right after a successful reset)
  if (user) return <Navigate to="/dashboard" replace />;

  const showError = (error) => {
    setErrors(getFieldErrors(error));
    setMessage(getErrorMessage(error, t));
  };

  const sendCode = async (e) => {
    e?.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      // The answer is the same whether or not the account exists, so we don't read it
      await api.post('/auth/password/forgot', { identifier });
      setStage('reset');
      setCode('');
      setResendAt(Date.now() + RESEND_SECONDS * 1000);
      setNow(Date.now());
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await resetPassword(identifier, code, newPassword);
      // user is now set, so the <Navigate> above takes over
    } catch (error) {
      showError(error);
      setBusy(false);
    }
  };

  const startOver = () => {
    setStage('ask');
    setErrors({});
    setMessage('');
  };

  return (
    <AuthShell>
      <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/20 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
          <Icon name="mail" className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t('auth.forgot.title')}</h1>

        {stage === 'ask' ? (
          <>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">{t('auth.forgot.subtitle')}</p>

            <form onSubmit={sendCode} noValidate className="mt-8 space-y-5" data-forgot-step="ask">
              <FormField
                id="identifier"
                label={t('auth.identifier')}
                type="text"
                autoComplete="username"
                placeholder={t('auth.identifierPlaceholder')}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setErrors({});
                }}
                error={errors.identifier}
                required
              />

              <Alert>{message}</Alert>

              <button type="submit" disabled={busy || !identifier.trim()} className={`${btn.primary} ${btn.md} w-full`}>
                {busy && <Spinner className="h-5 w-5" />}
                {busy ? t('common.pleaseWait') : t('auth.forgot.sendButton')}
              </button>
            </form>

            {/* Reset needs a verified email for now; SMS reset comes with real SMS delivery */}
            <p className="mt-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
              {t('auth.forgot.noEmailNote')}
            </p>
          </>
        ) : (
          <form onSubmit={submitReset} noValidate className="mt-4 space-y-5" data-forgot-step="reset">
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
              <p>{t('auth.forgot.sentInfo')}</p>
              <p className="mt-1 text-emerald-800/80 dark:text-emerald-300/80">{t('auth.forgot.checkSpam')}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="code" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('verify.codeLabel')}
              </label>
              <input
                id="code"
                name="code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setErrors({ ...errors, code: '' });
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                aria-invalid={Boolean(errors.code)}
                className="block h-14 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 text-center font-mono text-2xl tracking-[0.5em] text-slate-900 dark:text-slate-100 shadow-xs outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
              />
            </div>

            <PasswordField
              id="newPassword"
              label={t('auth.forgot.newPassword')}
              autoComplete="new-password"
              hint={t('auth.signup.passwordHint')}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErrors({ ...errors, newPassword: '' });
              }}
              error={errors.newPassword}
              required
            />

            <Alert>{message}</Alert>

            <button
              type="submit"
              disabled={busy || code.length !== 6 || newPassword.length < 8}
              className={`${btn.primary} ${btn.md} w-full`}
            >
              {busy && <Spinner className="h-5 w-5" />}
              {busy ? t('common.pleaseWait') : t('auth.forgot.resetButton')}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              {secondsLeft > 0 ? (
                <span className="text-slate-500 dark:text-slate-400">{t('verify.resendIn', { s: secondsLeft })}</span>
              ) : (
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={busy}
                  className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-60"
                >
                  {t('verify.resend')}
                </button>
              )}
              <button type="button" onClick={startOver} className="font-semibold text-slate-600 dark:text-slate-400 hover:underline">
                {t('auth.forgot.changeAccount')}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            {t('auth.forgot.backToLogin')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
