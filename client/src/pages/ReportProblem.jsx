import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import ProviderBox from '../components/appointments/ProviderBox';
import TextAreaField from '../components/TextAreaField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import useMyAppointment from '../hooks/useMyAppointment';
import { COMPLAINT_CATEGORIES, MIN_COMPLAINT_LENGTH } from '../constants/ratings';
import { formatDay, prettySlot } from '../utils/date';

function BackLink() {
  const { t } = useLanguage();
  return (
    <Link to="/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
      <Icon name="chevronLeft" className="h-4 w-4" />
      {t('complaints.back')}
    </Link>
  );
}

// Private complaint about one booking. Goes only to FikrNot admins.
export default function ReportProblem() {
  const { appointmentId } = useParams();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { appointment: a, error: loadError } = useMyAppointment(appointmentId);

  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const errors = {};
    if (!category) errors.category = t('complaints.categoryError');
    if (description.trim().length < MIN_COMPLAINT_LENGTH) errors.description = t('complaints.describeError');
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    setError('');
    try {
      await api.post('/complaints', { appointmentId, category, description: description.trim() });
      navigate('/complaints', { replace: true, state: { justSent: true } });
    } catch (err) {
      setError(getErrorMessage(err, t));
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(loadError, t)}</Alert>
      </div>
    );
  }
  if (a === undefined) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }
  if (!a || a.complaint?.status === 'open') {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <BackLink />
        <div className={`${card} mt-4 p-8 text-center`}>
          <Icon name="flag" className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-slate-700 dark:text-slate-300">{a ? t('complaints.alreadyOpen') : t('errors.generic')}</p>
          {a && (
            <Link to="/complaints" className={`${btn.secondary} ${btn.sm} mt-4`}>
              {t('complaints.mine')}
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
        <BackLink />
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('complaints.title')}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <Icon name="shieldCheck" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {t('complaints.subtitle')}
        </p>

        <p className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-sm font-medium text-red-900 dark:text-red-200">
          <Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0" />
          {t('complaints.emergency')}
        </p>

        <div className={`${card} mt-5 p-6 sm:p-8`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('complaints.about')}</p>
          <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
            {formatDay(a.date, language, { weekday: 'long', day: 'numeric', month: 'long' })} · {prettySlot(a.slot)}
          </p>
          <ProviderBox appointment={a} />

          <fieldset className="mt-6">
            <legend className="font-semibold text-slate-900 dark:text-slate-100">{t('complaints.what')}</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {COMPLAINT_CATEGORIES.map((id) => (
                <button
                  key={id}
                  type="button"
                  data-category={id}
                  aria-pressed={category === id}
                  onClick={() => {
                    setCategory(id);
                    setFieldErrors((e) => ({ ...e, category: undefined }));
                  }}
                  className={`flex min-h-12 items-center rounded-xl border-2 px-4 py-2 text-left text-sm font-semibold transition ${
                    category === id ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-red-200 dark:hover:border-red-800'
                  }`}
                >
                  {t(`complaints.categories.${id}`)}
                </button>
              ))}
            </div>
            {fieldErrors.category && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{fieldErrors.category}</p>}
          </fieldset>

          <div className="mt-6">
            <TextAreaField
              id="description"
              rows={5}
              maxLength={2000}
              label={t('complaints.describe')}
              placeholder={t('complaints.describePlaceholder')}
              hint={t('complaints.describeHint')}
              value={description}
              error={fieldErrors.description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFieldErrors((f) => ({ ...f, description: undefined }));
              }}
            />
          </div>

          <div className="mt-6 space-y-3">
            <Alert>{error}</Alert>
            <button type="button" onClick={submit} disabled={submitting} className={`${btn.danger} ${btn.lg} w-full`}>
              {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="flag" className="h-5 w-5" />}
              {t('complaints.submit')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
