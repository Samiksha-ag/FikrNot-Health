import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import AuthShell from '../components/AuthShell';
import FormField from '../components/FormField';
import PasswordField from '../components/PasswordField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { LANGUAGES } from '../i18n/languages';
import { isFullyVerified } from '../utils/verification';

// Roles a person can choose at signup (admin is never offered here)
const ROLE_OPTIONS = [
  { value: 'patient', icon: 'user' },
  { value: 'doctor', icon: 'stethoscope' },
  { value: 'lab', icon: 'flask' },
  { value: 'pharmacy', icon: 'pill' },
];

export default function Signup() {
  const { user, signup } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'patient',
    preferredLanguage: language, // default to the language the site is shown in
  }));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in. A brand-new (unverified) account must go to OTP verification first.
  // This also runs right after signup, so it has to agree with the navigate('/verify') below.
  if (user) return <Navigate to={isFullyVerified(user) ? '/dashboard' : '/verify'} replace />;

  const isPatient = form.role === 'patient';

  const setField = (name, value) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };
  const handleChange = (e) => setField(e.target.name, e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setErrors({});
    setSubmitting(true);
    try {
      await signup(form);
      // New accounts go straight to OTP verification
      navigate('/verify', { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setMessage(getErrorMessage(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/20 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t('auth.signup.title')}</h1>
        <p className="mt-1.5 text-slate-500 dark:text-slate-400">{t('auth.signup.subtitle')}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {/* Account type as selectable cards */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">{t('auth.signup.iAm')}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {ROLE_OPTIONS.map((role) => {
                const selected = form.role === role.value;
                return (
                  <button
                    key={role.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setField('role', role.value)}
                    className={`relative flex flex-col items-center rounded-2xl border p-3 text-center transition sm:p-4 ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 ring-4 ring-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white">
                        <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl ${
                        selected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon name={role.icon} className="h-5 w-5" />
                    </span>
                    <span className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t(`auth.signup.roles.${role.value}.label`)}
                    </span>
                    <span className="mt-0.5 hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                      {t(`auth.signup.roles.${role.value}.desc`)}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.role && <p className="mt-1.5 text-sm font-medium text-red-600 dark:text-red-400">{errors.role}</p>}
          </fieldset>

          <FormField
            id="name"
            label={t('auth.signup.fullName')}
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            required
          />
          <FormField
            id="phone"
            label={t('auth.signup.phone')}
            hint={t('auth.signup.phoneHint')}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={14}
            placeholder="98XXXXXXXX"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
            required
          />
          {/* Email is optional for patients, required for doctors and labs */}
          <FormField
            id="email"
            label={t('auth.email')}
            optionalLabel={isPatient ? t('auth.signup.optional') : undefined}
            hint={isPatient ? undefined : t('auth.signup.emailHintProfessional')}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            required={!isPatient}
          />
          <PasswordField
            id="password"
            label={t('auth.password')}
            autoComplete="new-password"
            hint={t('auth.signup.passwordHint')}
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            required
          />

          <div className="space-y-1.5">
            <label htmlFor="preferredLanguage" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('auth.signup.language')}
            </label>
            <div className="relative">
              <select
                id="preferredLanguage"
                name="preferredLanguage"
                value={form.preferredLanguage}
                onChange={handleChange}
                className="block h-12 w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 pr-10 text-base text-slate-900 dark:text-slate-100 shadow-xs outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
              <Icon
                name="chevronDown"
                className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          <Alert>{message}</Alert>

          <button type="submit" disabled={submitting} className={`${btn.primary} ${btn.md} w-full`}>
            {submitting && <Spinner className="h-5 w-5" />}
            {submitting ? t('common.pleaseWait') : t('auth.signup.button')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('auth.signup.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            {t('auth.signup.login')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
