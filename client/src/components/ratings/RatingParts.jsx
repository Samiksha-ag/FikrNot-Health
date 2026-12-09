import Icon from '../ui/Icon';
import useLanguage from '../../hooks/useLanguage';
import { formatLongDate } from '../../utils/date';
import { REVIEW_SCORES } from '../../constants/ratings';

// Building blocks for ratings: shown on the doctor profile, the rating form and the doctor's reviews page.

// Read-only row of 5 stars, e.g. 3.6 shows 4 filled stars
export function StarRow({ value, className = 'h-4 w-4' }) {
  const { t } = useLanguage();
  const filled = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={t('ratings.starAria', { n: value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" className={`${className} ${n <= filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
      ))}
    </span>
  );
}

// One question with 5 big star buttons (easy to tap on a phone)
export function StarPicker({ id, question, value, onChange }) {
  const { t } = useLanguage();
  const labels = t('ratings.starLabels');
  return (
    <fieldset id={id}>
      <legend className="font-semibold text-slate-900 dark:text-slate-100">{question}</legend>
      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            aria-label={`${t('ratings.starAria', { n })} (${labels[n - 1]})`}
            onClick={() => onChange(n)}
            className="grid h-12 w-12 place-items-center rounded-xl transition hover:bg-amber-50 dark:hover:bg-amber-950/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/30"
          >
            <Icon name="star" className={`h-9 w-9 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
          </button>
        ))}
        <span className={`ml-2 text-sm font-medium ${value ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400'}`}>{value ? labels[value - 1] : ''}</span>
      </div>
    </fieldset>
  );
}

// Big average + one bar per question
export function RatingSummary({ summary }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="shrink-0 text-center sm:w-36">
        <p className="text-4xl font-bold text-slate-900 dark:text-slate-100">{summary.overall.toFixed(1)}</p>
        <StarRow value={summary.overall} className="h-5 w-5" />
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {summary.count === 1 ? t('ratings.basedOnOne') : t('ratings.basedOn', { count: summary.count })}
        </p>
      </div>
      <dl className="flex-1 space-y-2">
        {REVIEW_SCORES.map((key) => (
          <div key={key} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 text-sm">
            <dt className="text-slate-600 dark:text-slate-400">{t(`ratings.questions.${key}`)}</dt>
            <dd className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${(summary[key] / 5) * 100}%` }} />
            </dd>
            <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">{summary[key].toFixed(1)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// One review: stars, the four scores, comment and the doctor's reply. `children` = extra controls (doctor's reply form).
export function ReviewCard({ review, children }) {
  const { t, language } = useLanguage();
  return (
    <article className="py-5" data-review-id={review.id}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StarRow value={review.overall} />
        <span className="font-semibold text-slate-900 dark:text-slate-100">{review.overall.toFixed(1)}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <Icon name="checkCircle" className="h-3.5 w-3.5" />
          {t('ratings.verifiedVisit')}
        </span>
        <span className="text-sm text-slate-500 dark:text-slate-400">{formatLongDate(review.createdAt, language)}</span>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        {REVIEW_SCORES.map((key) => (
          <span key={key}>
            {t(`ratings.questions.${key}`)}: <strong className="text-slate-700 dark:text-slate-300">{review[key]}</strong>/5
          </span>
        ))}
      </p>
      {review.comment && <p className="mt-2 whitespace-pre-line text-slate-800 dark:text-slate-200">{review.comment}</p>}
      {review.reply && (
        <div className="mt-3 rounded-xl border-l-4 border-emerald-500 bg-slate-50 dark:bg-slate-950 p-3 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
            <Icon name="message" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {t('ratings.doctorReply')}
          </p>
          <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-300">{review.reply.text}</p>
        </div>
      )}
      {children}
    </article>
  );
}
