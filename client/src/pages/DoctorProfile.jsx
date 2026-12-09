import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import MapPicker from '../components/MapPicker';
import StatusBadge from '../components/StatusBadge';
import DemoBadge, { DemoNotice } from '../components/DemoBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { WEEK_DAYS } from '../constants/doctor';
import { sessionsOn, prettySlot, todayIST, weekdayOf } from '../utils/date';
import { RatingSummary, ReviewCard } from '../components/ratings/RatingParts';
import useReviewPages from '../hooks/useReviewPages';

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

// Ratings from finished visits, 10 at a time
function ReviewsSection({ doctorId }) {
  const { t } = useLanguage();
  const { loading, data, reviews, hasMore, error, loadingMore, loadMore } = useReviewPages(`/doctors/${doctorId}/reviews`);

  return (
    <section id="reviews" className={`${card} p-6`}>
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
        <Icon name="star" className="h-5 w-5 text-amber-500" />
        {t('ratings.title')}
      </h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('ratings.whatWeRate')}</p>

      {error ? (
        <div className="mt-4">
          <Alert>{getErrorMessage(error, t)}</Alert>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-3 py-8 text-slate-500 dark:text-slate-400">
          <Spinner /> {t('common.loading')}
        </div>
      ) : data.summary.count === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-600 dark:text-slate-400">{t('ratings.none')}</p>
      ) : (
        <>
          <div className="mt-5">
            <RatingSummary summary={data.summary} />
          </div>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
          {hasMore && (
            <button type="button" onClick={loadMore} disabled={loadingMore} className={`${btn.secondary} ${btn.sm} w-full`}>
              {loadingMore && <Spinner className="h-4 w-4" />}
              {t('ratings.loadMore')}
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default function DoctorProfile() {
  const { id } = useParams();
  const { t, language } = useLanguage();
  const [doctor, setDoctor] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/doctors/${id}`)
      .then(({ data }) => active && setDoctor(data.doctor))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(error, t)}</Alert>
        <Link to="/doctors" className={`${btn.secondary} ${btn.md} mt-4`}>
          {t('profile.backToSearch')}
        </Link>
      </div>
    );
  }
  if (!doctor) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const v = doctor.verification || {}; // null for demo profiles (never checked)
  const clinic = doctor.clinic;
  const today = weekdayOf(todayIST());
  const verifiedOn = v.verifiedAt && new Date(v.verifiedAt).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const checks = [
    { icon: 'idCard', title: t('profile.checks.identity.title'), desc: t('profile.checks.identity.desc') },
    {
      icon: 'stethoscope',
      title: t('profile.checks.registration.title'),
      desc: t('profile.checks.registration.desc', { number: v.registrationNumber, council: v.stateCouncil }),
    },
    { icon: 'clinic', title: t('profile.checks.clinic.title'), desc: t('profile.checks.clinic.desc') },
  ];
  const directionsUrl = clinic
    ? `https://www.google.com/maps/dir/?api=1&destination=${clinic.latitude},${clinic.longitude}`
    : null;

  return (
    <div className="bg-slate-50 dark:bg-slate-950 pb-24 lg:pb-0">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/doctors" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('profile.backToSearch')}
        </Link>

        {/* Header */}
        <section className={`${card} mt-3 p-6 sm:p-8`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-emerald-100 dark:bg-emerald-900/40 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {initialsOf(doctor.name)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">Dr. {doctor.name}</h1>
                {doctor.isDemo ? <DemoBadge size="lg" /> : <StatusBadge status="verified" size="lg" />}
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                {t(`specialties.${doctor.specialty}`)} · {doctor.qualification}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {doctor.ratingCount > 0
                  ? t(doctor.ratingCount === 1 ? 'profile.ratingOne' : 'profile.rating', { avg: doctor.ratingAvg.toFixed(1), count: doctor.ratingCount })
                  : t('profile.noRatings')}
              </p>
            </div>
            <div className="hidden text-right lg:block">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('search.fee')}</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">₹{doctor.fee}</p>
              <Link to={`/book/${doctor.id}`} className={`${btn.primary} ${btn.lg} mt-3`}>
                <Icon name="calendar" className="h-5 w-5" />
                {t('search.book')}
              </Link>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              [t('search.fee'), `₹${doctor.fee}`],
              [t('profile.languages'), doctor.languages.join(', ')],
              [t('profile.gender'), t(`genders.${doctor.gender}`)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {/* What FikrNot verified (a demo profile says clearly that it is not real) */}
            {doctor.isDemo ? (
              <DemoNotice kind="doctor" />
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
              <p className="mt-4 text-xs text-emerald-900/80 dark:text-emerald-200/80">{t('profile.verifiedOn', { date: verifiedOn })}</p>
            </section>
            )}

            {/* Clinic */}
            {clinic && (
              <section className={`${card} p-6`}>
                <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                  <Icon name="clinic" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  {clinic.name}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{clinic.address}</p>
                <div className="mt-4">
                  <MapPicker value={{ lat: clinic.latitude, lng: clinic.longitude }} readOnly heightClass="h-56" />
                </div>
                <a href={directionsUrl} target="_blank" rel="noreferrer" className={`${btn.secondary} ${btn.sm} mt-3`}>
                  <Icon name="externalLink" className="h-4 w-4" />
                  {t('profile.directions')}
                </a>
                {clinic.photos.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {clinic.photos.map((url, index) => (
                      <a key={url} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                        <img
                          src={url}
                          alt={t('profile.clinicPhoto', { n: index + 1 })}
                          loading="lazy"
                          className="aspect-square w-full object-cover transition hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            )}

            <ReviewsSection doctorId={doctor.id} />
          </div>

          {/* Timings */}
          <aside className={`${card} h-fit p-6 lg:col-span-2`}>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <Icon name="clock" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              {t('profile.timings')}
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {WEEK_DAYS.map((day) => {
                const sessions = sessionsOn(doctor.timings, day);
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
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('profile.sessionNote')}</p>
          </aside>
        </div>
      </div>

      {/* Mobile: Book button always within reach */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3 backdrop-blur lg:hidden">
        <Link to={`/book/${doctor.id}`} className={`${btn.primary} ${btn.lg} w-full`}>
          <Icon name="calendar" className="h-5 w-5" />
          {t('profile.bookFor', { fee: doctor.fee })}
        </Link>
      </div>
    </div>
  );
}
