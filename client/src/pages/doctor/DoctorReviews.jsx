import { useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import { RatingSummary, ReviewCard } from '../../components/ratings/RatingParts';
import TextAreaField from '../../components/TextAreaField';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';
import useReviewPages from '../../hooks/useReviewPages';

// Reply (or edit the reply) under one review. The reply is public.
function ReplyBox({ review, onSaved }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(review.reply?.text || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (text.trim().length < 2) {
      setError(t('doctorReviews.replyError'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch(`/reviews/${review.id}/reply`, { text: text.trim() });
      onSaved(data.review);
      setOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${btn.ghost} ${btn.sm} mt-2 text-emerald-700 dark:text-emerald-400`}>
        <Icon name="message" className="h-4 w-4" />
        {review.reply ? t('doctorReviews.editReply') : t('doctorReviews.reply')}
      </button>
    );
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <TextAreaField
        id={`reply-${review.id}`}
        rows={3}
        maxLength={500}
        label={t('doctorReviews.replyLabel')}
        placeholder={t('doctorReviews.replyPlaceholder')}
        hint={t('doctorReviews.replyHint')}
        value={text}
        error={error}
        onChange={(e) => {
          setText(e.target.value);
          setError('');
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={saving} className={`${btn.primary} ${btn.sm}`}>
          {saving && <Spinner className="h-4 w-4" />}
          {t('doctorReviews.post')}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setText(review.reply?.text || '');
            setError('');
          }}
          className={`${btn.secondary} ${btn.sm}`}
        >
          {t('common.back')}
        </button>
      </div>
    </div>
  );
}

export default function DoctorReviews() {
  const { t } = useLanguage();
  const { loading, data, reviews, hasMore, error, loadingMore, loadMore, replaceReview } = useReviewPages('/reviews/doctor');

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('doctorReviews.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('doctorReviews.subtitle')}</p>

        {error ? (
          <div className="mt-6">
            <Alert>{getErrorMessage(error, t)}</Alert>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
            <Spinner /> {t('common.loading')}
          </div>
        ) : reviews.length === 0 ? (
          <div className={`${card} mt-6 p-8 text-center`}>
            <Icon name="star" className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              {data.verificationStatus === 'verified' ? t('doctorReviews.empty') : t('doctorReviews.notVerified')}
            </p>
          </div>
        ) : (
          <>
            <section className={`${card} mt-6 p-6`}>
              <RatingSummary summary={data.summary} />
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('ratings.whatWeRate')}</p>
            </section>
            <section className={`${card} mt-4 px-6`}>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review}>
                    <ReplyBox review={review} onSaved={replaceReview} />
                  </ReviewCard>
                ))}
              </div>
            </section>
            {hasMore && (
              <button type="button" onClick={loadMore} disabled={loadingMore} className={`${btn.secondary} ${btn.sm} mt-4 w-full`}>
                {loadingMore && <Spinner className="h-4 w-4" />}
                {t('ratings.loadMore')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
