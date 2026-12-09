import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import MapPicker from '../components/MapPicker';
import NablBadge from '../components/NablBadge';
import StatusBadge from '../components/StatusBadge';
import DemoBadge, { DemoNotice } from '../components/DemoBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { WEEK_DAYS } from '../constants/doctor';
import { sessionsOn, prettySlot, todayIST, weekdayOf, formatLongDate } from '../utils/date';
import { hindiNameOf, reportTimeLabel } from '../utils/tests';

export default function LabProfile() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const highlightTest = params.get('test');
  const { t, language } = useLanguage();
  const [lab, setLab] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/labs/${id}`)
      .then(({ data }) => active && setLab(data.lab))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, [id]);

  const backTo = highlightTest ? `/tests?test=${highlightTest}` : '/tests';

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(error, t)}</Alert>
        <Link to={backTo} className={`${btn.secondary} ${btn.md} mt-4`}>
          {t('labProfile.back')}
        </Link>
      </div>
    );
  }
  if (!lab) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const v = lab.verification || {}; // null for demo labs (never checked)
  const today = weekdayOf(todayIST());
  const highlighted = lab.prices.find((p) => p.test.id === highlightTest);
  const checks = [
    {
      icon: 'fileCheck',
      title: t('labProfile.checks.registration.title'),
      desc: t('labProfile.checks.registration.desc', { number: v.registrationNumber, authority: v.registeredWith }),
    },
    { icon: 'mapPin', title: t('labProfile.checks.location.title'), desc: t('labProfile.checks.location.desc') },
    ...(lab.nablAccredited
      ? [{ icon: 'shieldCheck', title: t('labProfile.checks.nabl.title'), desc: t('labProfile.checks.nabl.desc', { number: v.nablCertificateNumber || '' }) }]
      : []),
  ];
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lab.latitude},${lab.longitude}`;

  return (
    <div className={`bg-slate-50 dark:bg-slate-950 ${highlighted ? 'pb-24 lg:pb-0' : ''}`}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to={backTo} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('labProfile.back')}
        </Link>

        {/* Header */}
        <section className={`${card} mt-3 p-6 sm:p-8`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300">
              <Icon name="flask" className="h-10 w-10" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{lab.name}</h1>
                {lab.isDemo ? <DemoBadge size="lg" /> : <StatusBadge status="verified" size="lg" />}
                {lab.nablAccredited && <NablBadge />}
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-400">{lab.address}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('labProfile.testsOffered', { count: lab.prices.length })}</p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {/* Tests and prices */}
            <section className={`${card} overflow-hidden`}>
              <h2 className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 px-6 py-4 font-semibold text-slate-900 dark:text-slate-100">
                <Icon name="tag" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                {t('labProfile.prices')}
              </h2>
              {lab.prices.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">{t('labProfile.noPrices')}</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lab.prices.map((p) => {
                    const hindiName = language === 'hi' ? hindiNameOf(p.test) : null;
                    const isHighlighted = p.test.id === highlightTest;
                    return (
                      <li
                        key={p.test.id}
                        data-test-id={p.test.id}
                        className={`flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center ${isHighlighted ? 'bg-amber-50 dark:bg-amber-950/40' : ''}`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {p.test.name}
                            {hindiName && <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">({hindiName})</span>}
                          </p>
                          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Icon name="clock" className="h-4 w-4 text-slate-400" />
                              {t('labPrices.reportIn', { time: reportTimeLabel(p.reportTimeHours, t) })}
                            </span>
                            {p.homeCollection && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                <Icon name="mapPin" className="h-4 w-4" />
                                {t('labPrices.homeCollectionShort')}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xl font-bold text-slate-900 dark:text-slate-100">₹{p.price}</span>
                          <Link to={`/book-lab/${lab.id}?test=${p.test.id}`} className={`${isHighlighted ? btn.primary : btn.secondary} ${btn.sm}`}>
                            {t('tests.book')}
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="border-t border-slate-100 dark:border-slate-800 px-6 py-3 text-xs text-slate-500 dark:text-slate-400">{t('tests.priceNote')}</p>
            </section>

            {/* What FikrNot verified (a demo profile says clearly that it is not real) */}
            {lab.isDemo ? (
              <DemoNotice kind="lab" />
            ) : (
            <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/40 p-6">
              <h2 className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                <Icon name="shieldCheck" className="h-5 w-5" />
                {t('profile.whatWeVerified')}
              </h2>
              <ul className="mt-4 space-y-4">
                {checks.map((check) => (
                  <li key={check.title} className="flex gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm">
                      <Icon name={check.icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                        {check.title}
                        <Icon name="checkCircle" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{check.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-emerald-900/80 dark:text-emerald-200/80">
                {t('labProfile.verifiedOn', { date: formatLongDate(v.verifiedAt, language) })}
              </p>
            </section>
            )}

            {/* Location */}
            <section className={`${card} p-6`}>
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                <Icon name="mapPin" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                {t('labProfile.location')}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{lab.address}</p>
              <div className="mt-4">
                <MapPicker value={{ lat: lab.latitude, lng: lab.longitude }} readOnly heightClass="h-56" />
              </div>
              <a href={directionsUrl} target="_blank" rel="noreferrer" className={`${btn.secondary} ${btn.sm} mt-3`}>
                <Icon name="externalLink" className="h-4 w-4" />
                {t('profile.directions')}
              </a>
              {lab.photos.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {lab.photos.map((url, index) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                      <img
                        src={url}
                        alt={t('labProfile.photo', { n: index + 1 })}
                        loading="lazy"
                        className="aspect-square w-full object-cover transition hover:scale-105"
                      />
                    </a>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Timings */}
          <aside className={`${card} h-fit p-6 lg:col-span-2`}>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <Icon name="clock" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              {t('labProfile.timings')}
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {WEEK_DAYS.map((day) => {
                const sessions = sessionsOn(lab.timings, day);
                return (
                  <li key={day} className={`flex justify-between gap-4 py-2.5 ${day === today ? 'font-semibold' : ''}`}>
                    <span className="text-slate-700 dark:text-slate-300">
                      {t(`days.${day}`)}
                      {day === today && <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-400">{t('profile.today')}</span>}
                    </span>
                    <span className={sessions.length ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400'}>
                      {sessions.length ? sessions.map(prettySlot).join(', ') : t('profile.closed')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>

      {/* Mobile: Book button for the test the patient came for */}
      {highlighted && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3 backdrop-blur lg:hidden">
          <Link to={`/book-lab/${lab.id}?test=${highlighted.test.id}`} className={`${btn.primary} ${btn.lg} w-full`}>
            <Icon name="calendar" className="h-5 w-5" />
            {t('labProfile.bookFor', { test: highlighted.test.name, price: highlighted.price })}
          </Link>
        </div>
      )}
    </div>
  );
}
