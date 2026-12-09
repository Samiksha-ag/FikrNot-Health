import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Icon from '../components/ui/Icon';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { LANGUAGES } from '../i18n/languages';
import { isFullyVerified } from '../utils/verification';

// Icons for each role's quick actions (same order as the translated labels)
const ACTION_ICONS = {
  patient: ['mapPin', 'flask', 'pill', 'calendar', 'sparkles'],
  doctor: ['fileCheck', 'calendar', 'star'],
  lab: ['fileCheck', 'tag', 'calendar'],
  pharmacy: ['fileCheck', 'package'],
  admin: ['shieldCheck', 'alert', 'fileCheck'],
};

// Where each quick action goes (null = not built yet, shows "Coming soon").
// providerStatus = a doctor's, lab's or store's verification status (null = not applied yet).
const actionLinks = (role, providerStatus) => {
  const needsToApply = !providerStatus || providerStatus === 'rejected';
  if (role === 'doctor') return [needsToApply ? '/doctor/apply' : '/doctor/status', '/doctor/appointments', '/doctor/reviews'];
  if (role === 'lab') {
    return [needsToApply ? '/lab/apply' : '/lab/status', providerStatus ? '/lab/prices' : null, '/lab/bookings'];
  }
  if (role === 'pharmacy') return [needsToApply ? '/pharmacy/apply' : '/pharmacy/status', providerStatus ? '/pharmacy/orders' : null];
  if (role === 'admin') return ['/admin', '/admin/complaints', '/admin/audit'];
  if (role === 'patient') return ['/doctors', '/tests', '/medicines', '/appointments', '/assistant'];
  return [null, null, null];
};

// Roles that need admin verification, and where their own application is loaded from
const APPLICATION_URL = { doctor: '/doctors/application/me', lab: '/labs/application/me', pharmacy: '/pharmacies/application/me' };

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const role = ACTION_ICONS[user.role] ? user.role : 'patient';
  const verified = isFullyVerified(user);
  const actions = t(`dashboard.actions.${role}`);

  // A doctor's, lab's or store's verification status (null = not applied yet)
  const [providerStatus, setProviderStatus] = useState(null);
  useEffect(() => {
    if (!APPLICATION_URL[role]) return undefined;
    let active = true;
    api
      .get(APPLICATION_URL[role])
      .then(({ data }) => active && setProviderStatus(data.application?.verificationStatus || null))
      .catch(() => {}); // the dashboard still works; the status page shows real errors
    return () => {
      active = false;
    };
  }, [role]);

  const links = actionLinks(role, providerStatus);
  const nextText =
    APPLICATION_URL[role] && providerStatus
      ? t(`dashboard.next.${role}Status.${providerStatus}`)
      : t(`dashboard.next.${role}`);
  const languageLabel = LANGUAGES.find((l) => l.code === user.preferredLanguage)?.label;

  const details = [
    { label: t('dashboard.account.name'), value: user.name },
    { label: t('dashboard.account.phone'), value: user.phone || t('dashboard.account.notProvided') },
    { label: t('dashboard.account.email'), value: user.email || t('dashboard.account.notProvided') },
    { label: t('dashboard.account.language'), value: languageLabel || '—' },
    { label: t('dashboard.account.role'), value: t(`dashboard.roles.${role}`) },
  ];

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Welcome banner */}
        <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-emerald-600 to-teal-700 p-6 text-white sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/20 text-2xl font-bold">
              {initialsOf(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-bold sm:text-3xl">
                {t('dashboard.greeting', { name: user.name.split(' ')[0] })}
              </h1>
              <p className="mt-1 text-emerald-50/90">{t(`dashboard.subtitle.${role}`)}</p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">
              <Icon name="user" className="h-4 w-4" />
              {t(`dashboard.roles.${role}`)}
            </span>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Not verified yet: this comes first */}
            {!verified && (
              <section className="flex flex-col gap-4 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 sm:flex-row sm:items-center">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-500 text-white">
                  <Icon name="shieldCheck" className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <h2 className="font-semibold text-amber-900 dark:text-amber-200">{t('verify.banner.title')}</h2>
                  <p className="mt-0.5 text-sm text-amber-800 dark:text-amber-300">
                    {role === 'patient' ? t('verify.banner.patient') : t('verify.banner.professional')}
                  </p>
                </div>
                <Link to="/verify" className={`${btn.primary} ${btn.sm} shrink-0`}>
                  {t('verify.banner.button')}
                </Link>
              </section>
            )}

            {/* Next step */}
            <section className={`${card} p-6`}>
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                  <Icon name="sparkles" className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('dashboard.next.title')}</h2>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{nextText}</p>

                  {APPLICATION_URL[role] && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-slate-500 dark:text-slate-400">{t('dashboard.status.label')}:</span>
                      <StatusBadge status={providerStatus || 'notApplied'} />
                    </div>
                  )}
                  {links[0] && (
                    <Link to={links[0]} className={`${btn.primary} ${btn.sm} mt-4`}>
                      {actions[0]}
                      <Icon name="arrowRight" className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* Quick actions (switched on as features are built) */}
            <section>
              <h2 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">{t('dashboard.actions.title')}</h2>
              <div className={`grid gap-4 ${actions.length === 2 || actions.length > 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
                {actions.map((label, index) =>
                  links[index] ? (
                    <Link
                      key={label}
                      to={links[index]}
                      className={`${card} group flex flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md`}
                    >
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                        <Icon name={ACTION_ICONS[role][index]} className="h-5 w-5" />
                      </span>
                      <p className="flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                        {label}
                        <Icon name="arrowRight" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </p>
                    </Link>
                  ) : (
                    <div key={label} aria-disabled="true" className={`${card} flex flex-col gap-4 p-5 opacity-80`}>
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <Icon name={ACTION_ICONS[role][index]} className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{label}</p>
                        <span className="mt-2 inline-block rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t('common.comingSoon')}
                        </span>
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>
          </div>

          {/* Account details */}
          <aside className={`${card} h-fit p-6`}>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('dashboard.account.title')}</h2>
            <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {details.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className="truncate text-right font-medium text-slate-900 dark:text-slate-100">{row.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
