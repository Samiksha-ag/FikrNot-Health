import { Link } from 'react-router';
import StatusBadge from '../StatusBadge';
import Icon from '../ui/Icon';
import { btn, card } from '../ui/styles';
import useLanguage from '../../hooks/useLanguage';

// Building blocks shared by the doctor and lab "verification status" pages.

const HEADER_STYLE = {
  pending: 'from-amber-500 to-orange-500',
  verified: 'from-emerald-600 to-teal-700',
  rejected: 'from-red-600 to-rose-600',
  suspended: 'from-slate-600 to-slate-800',
};
const HEADER_ICON = { pending: 'clock', verified: 'shieldCheck', rejected: 'xCircle', suspended: 'alert' };

export function BackToDashboard() {
  const { t } = useLanguage();
  return (
    <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
      <Icon name="chevronLeft" className="h-4 w-4" />
      {t('common.backToDashboard')}
    </Link>
  );
}

export function JustSubmitted({ text }) {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
      <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
      {text}
    </div>
  );
}

// Big coloured header: what the status is, why (if rejected/suspended), and what to do next
export function StatusHero({ status, title, desc, reason, retryTo, retryLabel }) {
  const { t } = useLanguage();
  return (
    <section className={`relative mt-4 overflow-hidden rounded-3xl bg-linear-to-br p-6 text-white sm:p-8 ${HEADER_STYLE[status]}`}>
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/20">
          <Icon name={HEADER_ICON[status]} className="h-8 w-8" />
        </span>
        <div className="flex-1">
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 text-white/90">{desc}</p>
        </div>
      </div>
      {reason && (
        <div className="relative mt-5 rounded-xl bg-white/15 p-4 text-sm">
          <span className="font-semibold">{t('apply.reason')}:</span> {reason}
        </div>
      )}
      {status === 'rejected' && retryTo && (
        <Link
          to={retryTo}
          className={`${btn.md} relative mt-5 inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-5 font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40`}
        >
          {retryLabel}
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      )}
    </section>
  );
}

// "What our team checks" list: ticks turn green once verified
export function ChecksCard({ title, checks, verified }) {
  return (
    <section className={`${card} p-6`}>
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      <ul className="mt-4 space-y-3">
        {checks.map((check) => (
          <li key={check} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
            <span
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                verified ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon name={verified ? 'check' : 'clock'} className="h-3 w-3" strokeWidth={3} />
            </span>
            {check}
          </li>
        ))}
      </ul>
    </section>
  );
}

// Which documents we received. Never shows the documents themselves.
export function DocumentsCard({ documents }) {
  const { t } = useLanguage();
  return (
    <section className={`${card} p-6`}>
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('doctorStatus.documents')}</h2>
      <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
        {documents.map(([label, ok]) => (
          <li key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
            <span className="text-slate-700 dark:text-slate-300">{label}</span>
            <span className={`inline-flex items-center gap-1 font-semibold ${ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              <Icon name={ok ? 'checkCircle' : 'xCircle'} className="h-4 w-4" />
              {ok ? t('doctorStatus.received') : t('doctorStatus.missing')}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('doctorStatus.privateNote')}</p>
    </section>
  );
}

export function SummaryCard({ status, rows, children }) {
  const { t } = useLanguage();
  return (
    <aside className={`${card} h-fit p-6`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('doctorStatus.summary')}</h2>
        <StatusBadge status={status} />
      </div>
      <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{value || '—'}</dd>
          </div>
        ))}
      </dl>
      {children}
    </aside>
  );
}

// Shown on a status page when the user has not applied yet
export function NotAppliedCard({ applyTo, desc }) {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className={`${card} p-8 text-center`}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
          <Icon name="fileCheck" className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">{t('doctorStatus.notApplied.title')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{desc}</p>
        <Link to={applyTo} className={`${btn.primary} ${btn.md} mt-6`}>
          {t('doctorStatus.notApplied.button')}
        </Link>
      </div>
    </div>
  );
}
