import { useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import FormField from '../components/FormField';
import TextAreaField from '../components/TextAreaField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';

// Faces for ratings 1 to 5 (big and easy to tap, no reading needed)
const FACES = ['😞', '🙁', '😐', '🙂', '😄'];
const TYPES = ['suggestion', 'problem', 'praise', 'other'];

// Optional app feedback. Open to everyone, even without logging in.
// Only the rating is required; everything else can be left empty.
export default function Feedback() {
  const { t, language } = useLanguage();

  const [rating, setRating] = useState(0);
  const [type, setType] = useState('');
  const [message, setMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [allowPublic, setAllowPublic] = useState(false);
  const [ratingError, setRatingError] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setRatingError(t('feedback.ratingError'));
      return;
    }
    setSending(true);
    setError('');
    try {
      // The shared Axios client adds the login token when there is one
      await api.post('/feedback', {
        rating,
        type: type || undefined,
        message: message.trim() || undefined,
        // The name is only for the home page, so it is not sent without permission
        displayName: (allowPublic && displayName.trim()) || undefined,
        allowPublic,
        language,
      });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
          <div className={`${card} p-8 text-center sm:p-10`}>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <Icon name="checkCircle" className="h-9 w-9" />
            </span>
            <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">{t('feedback.thanksTitle')}</h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400">{t('feedback.thanksText')}</p>
            <Link to="/" className={`${btn.primary} ${btn.md} mt-6`}>
              {t('feedback.backHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('feedback.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('feedback.subtitle')}</p>

        <form onSubmit={submit} noValidate className={`${card} mt-6 space-y-7 p-6 sm:p-8`}>
          {/* 1. Rating: the only required part */}
          <fieldset>
            <legend className="font-semibold text-slate-900 dark:text-slate-100">{t('feedback.ratingQuestion')}</legend>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {FACES.map((face, index) => {
                const value = index + 1;
                const selected = rating === value;
                return (
                  <button
                    key={value}
                    type="button"
                    data-rating={value}
                    aria-pressed={selected}
                    aria-label={t(`feedback.ratings.${value}`)}
                    onClick={() => {
                      setRating(value);
                      setRatingError('');
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-3 transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-200 dark:hover:border-emerald-800'
                    }`}
                  >
                    <span className={`text-3xl transition sm:text-4xl ${rating && !selected ? 'opacity-40' : ''}`} aria-hidden="true">
                      {face}
                    </span>
                    <span className={`text-center text-xs font-medium ${selected ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
                      {t(`feedback.ratings.${value}`)}
                    </span>
                  </button>
                );
              })}
            </div>
            {ratingError && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{ratingError}</p>}
          </fieldset>

          {/* 2. Type: optional chips (tap again to clear) */}
          <fieldset>
            <legend className="flex w-full items-baseline justify-between font-semibold text-slate-900 dark:text-slate-100">
              <span>{t('feedback.typeLabel')}</span>
              <span className="text-xs font-normal text-slate-400">{t('feedback.optional')}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {TYPES.map((id) => (
                <button
                  key={id}
                  type="button"
                  data-type={id}
                  aria-pressed={type === id}
                  onClick={() => setType((current) => (current === id ? '' : id))}
                  className={`h-11 rounded-full border-2 px-4 text-sm font-semibold transition ${
                    type === id
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-200 dark:hover:border-emerald-800'
                  }`}
                >
                  {t(`feedback.types.${id}`)}
                </button>
              ))}
            </div>
          </fieldset>

          {/* 3. Message: optional */}
          <div className="space-y-3">
            <TextAreaField
              id="message"
              rows={4}
              maxLength={1000}
              label={`${t('feedback.messageLabel')} (${t('feedback.optional')})`}
              placeholder={t('feedback.messagePlaceholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p className="flex items-start gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Icon name="shieldCheck" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              {t('feedback.privacy')}
            </p>
            <p className="flex items-start gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Icon name="flag" className="mt-0.5 h-4 w-4 shrink-0" />
              {t('feedback.complaintHint')}
            </p>
          </div>

          {/* 4. Home page permission: off by default */}
          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                name="allowPublic"
                checked={allowPublic}
                onChange={(e) => setAllowPublic(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-emerald-600"
              />
              <span>
                <span className="block font-medium text-slate-900 dark:text-slate-100">{t('feedback.allowPublic')}</span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">{t('feedback.allowPublicHint')}</span>
              </span>
            </label>
            {allowPublic && (
              <FormField
                id="displayName"
                maxLength={40}
                autoComplete="off"
                label={t('feedback.nameLabel')}
                optionalLabel={t('feedback.optional')}
                placeholder={t('feedback.namePlaceholder')}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            )}
          </div>

          {error && <Alert>{error}</Alert>}

          <button type="submit" disabled={sending} className={`${btn.primary} ${btn.lg} w-full`}>
            {sending ? (
              <>
                <Spinner className="h-5 w-5" /> {t('feedback.sending')}
              </>
            ) : (
              <>
                <Icon name="message" className="h-5 w-5" />
                {t('feedback.send')}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
