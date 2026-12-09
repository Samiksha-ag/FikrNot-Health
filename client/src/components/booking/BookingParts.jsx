import { Link } from 'react-router';
import Icon from '../ui/Icon';
import { btn, card } from '../ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { formatDay, prettySlot } from '../../utils/date';

// Building blocks shared by "book a doctor visit" and "book a lab test".

// Shown instead of the booking form until the mobile number is verified
export function VerifyPhoneCard() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className={`${card} p-8 text-center`}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
          <Icon name="smartphone" className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">{t('booking.verifyFirst.title')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{t('booking.verifyFirst.desc')}</p>
        <Link to="/verify" className={`${btn.primary} ${btn.md} mt-6`}>
          {t('verify.banner.button')}
        </Link>
      </div>
    </div>
  );
}

// "1 Safety check  2 Day and time"
export function BookingSteps({ step }) {
  const { t } = useLanguage();
  return (
    <ol className="mt-5 flex gap-2 text-sm font-semibold">
      {['safety', 'details'].map((name, index) => {
        const current = step === name || (step === 'emergency' && name === 'safety');
        const done = name === 'safety' && step === 'details';
        return (
          <li
            key={name}
            className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2 ${
              current ? 'bg-emerald-600 text-white' : done ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300' : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white/25 text-xs">
              {done ? <Icon name="check" className="h-3.5 w-3.5" /> : index + 1}
            </span>
            {t(`booking.steps.${name}`)}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Pick a day (big date buttons) and then a session on that day.
 * days: from openDays(timings, BOOKING_DAYS_AHEAD)
 */
export function DaySessionPicker({ days, date, slot, onChange, sessionHint }) {
  const { t, language } = useLanguage();
  const chosenDay = days.find((d) => d.date === date);
  const dayLabel = (day) =>
    day.offset === 0 ? t('booking.today') : day.offset === 1 ? t('booking.tomorrow') : formatDay(day.date, language, { weekday: 'short' });

  return (
    <>
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('booking.chooseDay')}</h2>
        {days.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t('booking.noDays')}</p>
        ) : (
          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2">
            {days.map((day) => {
              const selected = day.date === date;
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange(day.date, day.sessions.length === 1 ? day.sessions[0] : '')}
                  className={`flex w-20 shrink-0 flex-col items-center rounded-2xl border-2 px-2 py-3 transition ${
                    selected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <span className="text-xs font-semibold">{dayLabel(day)}</span>
                  <span className="text-2xl font-bold">{formatDay(day.date, language, { day: 'numeric' })}</span>
                  <span className="text-xs">{formatDay(day.date, language, { month: 'short' })}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {chosenDay && (
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('booking.chooseTime')}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {chosenDay.sessions.map((session) => (
              <button
                key={session}
                type="button"
                aria-pressed={slot === session}
                onClick={() => onChange(date, session)}
                className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold transition ${
                  slot === session ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700'
                }`}
              >
                <Icon name="clock" className="h-4 w-4" />
                {prettySlot(session)}
              </button>
            ))}
          </div>
          {sessionHint && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{sessionHint}</p>}
        </section>
      )}
    </>
  );
}

// "Summary" box before the confirm button. rows: [[label, value], ...]
export function BookingSummary({ rows }) {
  const { t } = useLanguage();
  return (
    <section className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-5">
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('booking.summary')}</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
