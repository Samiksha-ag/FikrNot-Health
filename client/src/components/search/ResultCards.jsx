import { Link } from 'react-router';
import StatusBadge from '../StatusBadge';
import NablBadge from '../NablBadge';
import DemoBadge from '../DemoBadge';
import Icon from '../ui/Icon';
import { btn, card } from '../ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { reportTimeLabel } from '../../utils/tests';
import { todayIST, weekdayOf, sessionsOn, prettySlot } from '../../utils/date';

// Result cards shared by the search pages and the AI assistant page.
// Only verified doctors and labs ever reach these cards.

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export function DoctorCard({ doctor, active = false, onHover = () => {} }) {
  const { t } = useLanguage();
  const todaySessions = sessionsOn(doctor.timings, weekdayOf(todayIST()));

  return (
    <article
      onMouseEnter={() => onHover(doctor.id)}
      onFocus={() => onHover(doctor.id)}
      className={`${card} p-5 transition ${active ? 'border-amber-400 ring-2 ring-amber-200 dark:ring-amber-700' : ''}`}
    >
      <div className="flex gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-lg font-bold text-emerald-700 dark:text-emerald-400">
          {initialsOf(doctor.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Dr. {doctor.name}</h3>
            {doctor.isDemo ? <DemoBadge /> : <StatusBadge status="verified" />}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t(`specialties.${doctor.specialty}`)} · {doctor.qualification}
          </p>
          <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
            {doctor.clinic.name}, {doctor.clinic.address}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2 py-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{t('search.fee')}</dt>
          <dd className="font-bold text-slate-900 dark:text-slate-100">₹{doctor.fee}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2 py-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{t('search.distance')}</dt>
          <dd className="font-bold text-slate-900 dark:text-slate-100">{doctor.distanceKm} km</dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2 py-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{t('search.rating')}</dt>
          <dd className="font-bold text-slate-900 dark:text-slate-100">
            {doctor.ratingCount > 0 ? `★ ${doctor.ratingAvg.toFixed(1)} (${doctor.ratingCount})` : t('search.new')}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="clock" className="h-4 w-4 text-slate-400" />
          {todaySessions.length
            ? t('search.openToday', { times: todaySessions.map(prettySlot).join(', ') })
            : t('search.closedToday')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="globe" className="h-4 w-4 text-slate-400" />
          {doctor.languages.join(', ')}
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        <Link to={`/doctors/${doctor.id}`} className={`${btn.secondary} ${btn.md} flex-1`}>
          {t('search.viewProfile')}
        </Link>
        <Link to={`/book/${doctor.id}`} className={`${btn.primary} ${btn.md} flex-1`}>
          <Icon name="calendar" className="h-4 w-4" />
          {t('search.book')}
        </Link>
      </div>
    </article>
  );
}

// A verified lab's price for one test
export function LabCard({ lab, testId, active = false, onHover = () => {} }) {
  const { t } = useLanguage();
  const todaySessions = sessionsOn(lab.timings, weekdayOf(todayIST()));

  return (
    <article
      onMouseEnter={() => onHover(lab.id)}
      onFocus={() => onHover(lab.id)}
      className={`${card} p-5 transition ${active ? 'border-amber-400 ring-2 ring-amber-200 dark:ring-amber-700' : ''}`}
    >
      <div className="flex gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300">
          <Icon name="flask" className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{lab.name}</h3>
            {lab.isDemo ? <DemoBadge /> : <StatusBadge status="verified" />}
            {lab.nablAccredited && <NablBadge />}
          </div>
          <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{lab.address}</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-2 py-2">
          <dt className="text-xs text-emerald-800 dark:text-emerald-300">{t('tests.price')}</dt>
          <dd className="text-lg font-bold text-emerald-800 dark:text-emerald-300">₹{lab.price}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2 py-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{t('search.distance')}</dt>
          <dd className="font-bold text-slate-900 dark:text-slate-100">{lab.distanceKm} km</dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2 py-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{t('tests.report')}</dt>
          <dd className="font-bold text-slate-900 dark:text-slate-100">{reportTimeLabel(lab.reportTimeHours, t)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="clock" className="h-4 w-4 text-slate-400" />
          {todaySessions.length
            ? t('search.openToday', { times: todaySessions.map(prettySlot).join(', ') })
            : t('search.closedToday')}
        </span>
        {lab.homeCollection && (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
            <Icon name="mapPin" className="h-4 w-4" />
            {t('labPrices.homeCollectionShort')}
          </span>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Link to={`/labs/${lab.id}?test=${testId}`} className={`${btn.secondary} ${btn.md} flex-1`}>
          {t('tests.viewLab')}
        </Link>
        <Link to={`/book-lab/${lab.id}?test=${testId}`} className={`${btn.primary} ${btn.md} flex-1`}>
          <Icon name="calendar" className="h-4 w-4" />
          {t('tests.book')}
        </Link>
      </div>
    </article>
  );
}
