import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import AppointmentBadge from '../components/AppointmentBadge';
import ProviderBox from '../components/appointments/ProviderBox';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { todayIST, formatDay, prettySlot } from '../utils/date';
import { EMERGENCY_NUMBER } from '../constants/safety';

const isUpcoming = (a) => ['requested', 'accepted'].includes(a.status) && a.date >= todayIST();

function AppointmentCard({ appointment, onCancel, busy }) {
  const { t, language } = useLanguage();
  const a = appointment;
  const canCancel = isUpcoming(a);

  return (
    <article className={`${card} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatDay(a.date, language, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
            <Icon name="clock" className="h-4 w-4 text-slate-400" />
            {prettySlot(a.slot)}
          </p>
        </div>
        <AppointmentBadge appointment={a} />
      </div>

      <ProviderBox appointment={a} />

      {a.status === 'requested' && (
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-300">{t(a.type === 'lab' ? 'appointments.waitingLab' : 'appointments.waiting')}</p>
      )}
      {a.status === 'accepted' && (
        <p className="mt-3 text-sm text-emerald-800 dark:text-emerald-300">
          {t(a.type === 'lab' ? (a.homeCollection ? 'appointments.confirmedHome' : 'appointments.confirmedLab') : 'appointments.confirmedNote')}
        </p>
      )}

      {a.referredToHospital && (
        <div className="mt-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-900 dark:text-red-200">
          <p className="font-semibold">{t('appointments.referred')}</p>
          {a.doctorNote && <p className="mt-1">“{a.doctorNote}”</p>}
          <a href={`tel:${EMERGENCY_NUMBER}`} className="mt-2 inline-flex items-center gap-1.5 font-semibold underline">
            <Icon name="phone" className="h-4 w-4" />
            {t('redFlags.emergency.call', { number: EMERGENCY_NUMBER })}
          </a>
        </div>
      )}

      {a.status === 'cancelled' && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {t(`appointments.cancelledBy.${a.cancelledBy || 'patient'}`)}
          {a.cancelReason && <span className="block text-slate-500 dark:text-slate-400">“{a.cancelReason}”</span>}
        </p>
      )}

      {a.review && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
          <Icon name="star" className="h-4 w-4 fill-amber-400 text-amber-400" />
          {t('appointments.yourRating', { stars: a.review.overall.toFixed(1) })}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {a.canReview && (
          <Link to={`/rate/${a.id}`} className={`${btn.primary} ${btn.sm}`}>
            <Icon name="star" className="h-4 w-4" />
            {t('appointments.rate')}
          </Link>
        )}
        {canCancel && (
          <button type="button" onClick={() => onCancel(a)} disabled={busy} className={`${btn.ghost} ${btn.sm} text-red-700 dark:text-red-400`}>
            {busy ? <Spinner className="h-4 w-4" /> : <Icon name="xCircle" className="h-4 w-4" />}
            {t(a.type === 'lab' ? 'appointments.cancelBooking' : 'appointments.cancel')}
          </button>
        )}
        {/* One open complaint per booking; after it is answered the patient can report again */}
        {a.complaint ? (
          <Link
            to="/complaints"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              a.complaint.status === 'open' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Icon name="flag" className="h-3.5 w-3.5" />
            {t(a.complaint.status === 'open' ? 'appointments.complaintOpen' : 'appointments.complaintClosed')}
          </Link>
        ) : null}
        {a.complaint?.status !== 'open' && (
          <Link to={`/report/${a.id}`} className={`${btn.ghost} ${btn.sm} text-slate-500 dark:text-slate-400`}>
            <Icon name="flag" className="h-4 w-4" />
            {t('appointments.report')}
          </Link>
        )}
      </div>
    </article>
  );
}

export default function MyAppointments() {
  const { t } = useLanguage();
  const location = useLocation();
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState(null);
  // null = choose automatically (below). After rating, open the Past tab where that visit is.
  const [tab, setTab] = useState(location.state?.justRated ? 'past' : null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => {
    return api
      .get('/appointments/mine')
      .then(({ data }) => setAppointments(data.appointments))
      .catch(setError);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (appointment) => {
    if (!window.confirm(t('appointments.cancelConfirm'))) return;
    setBusyId(appointment.id);
    setActionError('');
    try {
      await api.patch(`/appointments/${appointment.id}`, { action: 'cancel' });
      await load();
    } catch (err) {
      setActionError(getErrorMessage(err, t));
    } finally {
      setBusyId(null);
    }
  };

  const upcoming = (appointments || []).filter(isUpcoming).sort((a, b) => a.date.localeCompare(b.date));
  const past = (appointments || []).filter((a) => !isUpcoming(a));
  // Nothing upcoming but something past (e.g. a visit to rate)? Open Past so it is not hidden.
  const activeTab = tab ?? (upcoming.length === 0 && past.length > 0 ? 'past' : 'upcoming');
  const shown = activeTab === 'upcoming' ? upcoming : past;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('appointments.title')}</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{t('appointments.subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/doctors" className={`${btn.primary} ${btn.sm}`}>
              <Icon name="search" className="h-4 w-4" />
              {t('appointments.findDoctor')}
            </Link>
            <Link to="/tests" className={`${btn.secondary} ${btn.sm}`}>
              <Icon name="flask" className="h-4 w-4" />
              {t('appointments.bookTest')}
            </Link>
          </div>
        </div>

        {location.state?.justBooked && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t(location.state.justBooked === 'lab' ? 'appointments.justBookedLab' : 'appointments.justBooked')}
          </div>
        )}
        {location.state?.justRated && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t('appointments.justRated')}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-700/70 p-1">
          {[
            ['upcoming', upcoming.length],
            ['past', past.length],
          ].map(([name, count]) => (
            <button
              key={name}
              type="button"
              aria-pressed={activeTab === name}
              onClick={() => setTab(name)}
              className={`h-10 rounded-lg text-sm font-semibold ${activeTab === name ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow' : 'text-slate-600 dark:text-slate-400'}`}
            >
              {t(`appointments.tabs.${name}`)} ({count})
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {actionError && <Alert>{actionError}</Alert>}
          {error ? (
            <Alert>{getErrorMessage(error, t)}</Alert>
          ) : !appointments ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> {t('common.loading')}
            </div>
          ) : shown.length === 0 ? (
            <div className={`${card} p-8 text-center`}>
              <Icon name="calendar" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600 dark:text-slate-400">{t(`appointments.empty.${activeTab}`)}</p>
            </div>
          ) : (
            shown.map((a) => <AppointmentCard key={a.id} appointment={a} onCancel={cancel} busy={busyId === a.id} />)
          )}
        </div>

        <Link to="/complaints" className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="flag" className="h-4 w-4" />
          {t('appointments.myComplaints')}
        </Link>
      </div>
    </div>
  );
}
