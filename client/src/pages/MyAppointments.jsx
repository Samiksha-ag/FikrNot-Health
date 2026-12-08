import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import AppointmentBadge from '../components/AppointmentBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { todayIST, formatDay, prettySlot } from '../utils/date';
import { EMERGENCY_NUMBER } from '../constants/safety';

// Who the patient is seeing: a doctor at a clinic, or a test at a lab
function ProviderBox({ appointment: a }) {
  const { t } = useLanguage();
  if (a.type === 'lab') {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
        <p className="flex items-center gap-1.5 font-semibold text-slate-900">
          <Icon name="flask" className="h-4 w-4 text-sky-600" />
          {a.test?.name} · ₹{a.price}
        </p>
        {a.lab && (
          <Link to={`/labs/${a.lab.id}`} className="mt-1 block text-slate-700 hover:text-emerald-700">
            {a.lab.name}, {a.lab.address}
          </Link>
        )}
        <p className="mt-1 text-slate-500">
          {a.homeCollection ? t('appointments.homeCollectionAt', { address: a.collectionAddress }) : t('appointments.atLab')}
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
      <Link to={`/doctors/${a.doctor.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
        Dr. {a.doctor.name}
      </Link>
      <p className="text-slate-600">
        {t(`specialties.${a.doctor.specialty}`)} · ₹{a.doctor.fee}
      </p>
      {a.clinic && (
        <p className="mt-1 text-slate-500">
          {a.clinic.name}, {a.clinic.address}
        </p>
      )}
    </div>
  );
}

const isUpcoming = (a) => ['requested', 'accepted'].includes(a.status) && a.date >= todayIST();

function AppointmentCard({ appointment, onCancel, busy }) {
  const { t, language } = useLanguage();
  const a = appointment;
  const canCancel = isUpcoming(a);

  return (
    <article className={`${card} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-slate-900">{formatDay(a.date, language, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="flex items-center gap-1.5 text-sm text-slate-600">
            <Icon name="clock" className="h-4 w-4 text-slate-400" />
            {prettySlot(a.slot)}
          </p>
        </div>
        <AppointmentBadge appointment={a} />
      </div>

      <ProviderBox appointment={a} />

      {a.status === 'requested' && (
        <p className="mt-3 text-sm text-amber-800">{t(a.type === 'lab' ? 'appointments.waitingLab' : 'appointments.waiting')}</p>
      )}
      {a.status === 'accepted' && (
        <p className="mt-3 text-sm text-emerald-800">
          {t(a.type === 'lab' ? (a.homeCollection ? 'appointments.confirmedHome' : 'appointments.confirmedLab') : 'appointments.confirmedNote')}
        </p>
      )}

      {a.referredToHospital && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">{t('appointments.referred')}</p>
          {a.doctorNote && <p className="mt-1">“{a.doctorNote}”</p>}
          <a href={`tel:${EMERGENCY_NUMBER}`} className="mt-2 inline-flex items-center gap-1.5 font-semibold underline">
            <Icon name="phone" className="h-4 w-4" />
            {t('redFlags.emergency.call', { number: EMERGENCY_NUMBER })}
          </a>
        </div>
      )}

      {a.status === 'cancelled' && (
        <p className="mt-3 text-sm text-slate-600">
          {t(`appointments.cancelledBy.${a.cancelledBy || 'patient'}`)}
          {a.cancelReason && <span className="block text-slate-500">“{a.cancelReason}”</span>}
        </p>
      )}

      {canCancel && (
        <button type="button" onClick={() => onCancel(a)} disabled={busy} className={`${btn.ghost} ${btn.sm} mt-3 text-red-700`}>
          {busy ? <Spinner className="h-4 w-4" /> : <Icon name="xCircle" className="h-4 w-4" />}
          {t(a.type === 'lab' ? 'appointments.cancelBooking' : 'appointments.cancel')}
        </button>
      )}
    </article>
  );
}

export default function MyAppointments() {
  const { t } = useLanguage();
  const location = useLocation();
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('upcoming');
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
  const shown = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t('appointments.title')}</h1>
            <p className="mt-1 text-slate-600">{t('appointments.subtitle')}</p>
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
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t(location.state.justBooked === 'lab' ? 'appointments.justBookedLab' : 'appointments.justBooked')}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1">
          {[
            ['upcoming', upcoming.length],
            ['past', past.length],
          ].map(([name, count]) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className={`h-10 rounded-lg text-sm font-semibold ${tab === name ? 'bg-white text-slate-900 shadow' : 'text-slate-600'}`}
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
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <Spinner /> {t('common.loading')}
            </div>
          ) : shown.length === 0 ? (
            <div className={`${card} p-8 text-center`}>
              <Icon name="calendar" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600">{t(`appointments.empty.${tab}`)}</p>
            </div>
          ) : (
            shown.map((a) => <AppointmentCard key={a.id} appointment={a} onCancel={cancel} busy={busyId === a.id} />)
          )}
        </div>
      </div>
    </div>
  );
}
