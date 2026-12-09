import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import ProviderBox from '../components/appointments/ProviderBox';
import { StarPicker } from '../components/ratings/RatingParts';
import TextAreaField from '../components/TextAreaField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import useMyAppointment from '../hooks/useMyAppointment';
import { REVIEW_SCORES } from '../constants/ratings';
import { formatDay, prettySlot } from '../utils/date';

function BackLink() {
  const { t } = useLanguage();
  return (
    <Link to="/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
      <Icon name="chevronLeft" className="h-4 w-4" />
      {t('rateVisit.back')}
    </Link>
  );
}

export default function RateVisit() {
  const { appointmentId } = useParams();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { appointment: a, error: loadError } = useMyAppointment(appointmentId);

  const [scores, setScores] = useState({});
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (REVIEW_SCORES.some((key) => !scores[key])) {
      setError(t('rateVisit.missing'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/reviews', { appointmentId, ...scores, comment: comment.trim() });
      navigate('/appointments', { replace: true, state: { justRated: true } });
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
  // Not theirs, already rated, not finished, or too old
  if (!a || !a.canReview) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <BackLink />
        <div className={`${card} mt-4 p-8 text-center`}>
          <Icon name={a?.review ? 'checkCircle' : 'star'} className={`mx-auto h-10 w-10 ${a?.review ? 'text-emerald-500' : 'text-slate-300'}`} />
          <p className="mt-3 text-slate-700 dark:text-slate-300">{a?.review ? t('rateVisit.already') : t('rateVisit.cannot')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
        <BackLink />
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('rateVisit.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('rateVisit.subtitle')}</p>

        <div className={`${card} mt-6 p-6 sm:p-8`}>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {formatDay(a.date, language, { weekday: 'long', day: 'numeric', month: 'long' })} · {prettySlot(a.slot)}
          </p>
          <ProviderBox appointment={a} />

          <p className="mt-5 flex items-start gap-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 p-3 text-sm text-sky-900 dark:text-sky-200">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            {t('rateVisit.notAbout')}
          </p>

          <div className="mt-6 space-y-6">
            {REVIEW_SCORES.map((key) => (
              <StarPicker
                key={key}
                id={`score-${key}`}
                question={t(`ratings.ask.${key}`)}
                value={scores[key] || 0}
                onChange={(n) => {
                  setScores((s) => ({ ...s, [key]: n }));
                  setError('');
                }}
              />
            ))}

            <TextAreaField
              id="comment"
              label={t('rateVisit.comment')}
              placeholder={t('rateVisit.commentPlaceholder')}
              hint={t('rateVisit.commentHint')}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />

            <Alert>{error}</Alert>
            <button type="button" onClick={submit} disabled={submitting} className={`${btn.primary} ${btn.lg} w-full`}>
              {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="star" className="h-5 w-5" />}
              {t('rateVisit.submit')}
            </button>
          </div>
        </div>

        <Link to={`/report/${a.id}`} className="mt-4 flex items-center justify-center gap-1.5 text-sm font-semibold text-red-700 dark:text-red-400 hover:underline">
          <Icon name="flag" className="h-4 w-4" />
          {t('rateVisit.seriousProblem')}
        </Link>
      </div>
    </div>
  );
}
