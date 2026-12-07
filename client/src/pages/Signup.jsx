import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import FormField from '../components/FormField';
import Bilingual from '../components/Bilingual';
import useAuth from '../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { SIGNUP_ROLES, LANGUAGE_OPTIONS } from '../constants';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'patient',
  preferredLanguage: 'hi',
};

export default function Signup() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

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
      navigate('/dashboard', { replace: true });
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
        <Bilingual en="Create account" hi="नया अकाउंट बनाएं" />
      </h1>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Who are you? Big buttons instead of a dropdown */}
        <fieldset>
          <legend className="mb-2 font-semibold text-slate-800">
            <Bilingual en="I am a" hi="मैं हूँ" />
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {SIGNUP_ROLES.map((role) => {
              const selected = form.role === role.value;
              return (
                <button
                  key={role.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setField('role', role.value)}
                  className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 font-semibold ${
                    selected
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <span className="text-2xl" aria-hidden="true">
                    {role.icon}
                  </span>
                  <Bilingual en={role.en} hi={role.hi} className="items-center text-sm" />
                </button>
              );
            })}
          </div>
          {errors.role && <p className="mt-1 text-sm font-medium text-red-600">{errors.role}</p>}
        </fieldset>

        <FormField
          id="name"
          en="Full name"
          hi="पूरा नाम"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          required
        />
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
          id="phone"
          en="Mobile number (optional)"
          hi="मोबाइल नंबर (ज़रूरी नहीं)"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
        />
        <FormField
          id="password"
          en="Password"
          hi="पासवर्ड"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters / कम से कम 8 अक्षर"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        <fieldset>
          <legend className="mb-2 font-semibold text-slate-800">
            <Bilingual en="Preferred language" hi="पसंदीदा भाषा" />
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((lang) => {
              const selected = form.preferredLanguage === lang.value;
              return (
                <button
                  key={lang.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setField('preferredLanguage', lang.value)}
                  className={`min-h-12 rounded-xl border-2 text-lg font-semibold ${
                    selected
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </fieldset>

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
          {submitting ? 'Please wait… / रुकिए…' : 'Create account / अकाउंट बनाएं'}
        </button>
      </form>

      <p className="mt-5 text-center text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-emerald-700 underline">
          Login / लॉग इन
        </Link>
      </p>
    </div>
  );
}
