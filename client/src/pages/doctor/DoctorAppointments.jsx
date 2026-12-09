import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import AppointmentBadge from '../../components/AppointmentBadge';
import TextAreaField from '../../components/TextAreaField';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { todayIST, formatDay, prettySlot } from '../../utils/date';

const TABS = {
  requests: (a) => a.status === 'requested',
  upcoming: (a) => a.status === 'accepted',
  past: (a) => ['completed', 'cancelled'].includes(a.status),
};

function VisitCard({ appointment, onAction }) {
  const { t, language } = useLanguage();
  const a = appointment;
  const [mode, setMode] = useState(null); // 'cancel' | 'refer' | null
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action, text) => {
    setBusy(true);
    setError('');
    try {
      await onAction(a.id, action, text);
      setMode(null);
      setReason('');
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const isPast = a.date < todayIST();
  const canComplete = a.status === 'accepted' && a.date <= todayIST();
  const active = ['requested', 'accepted'].includes(a.status);

  return (
    <article className={`${card} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{a.patient?.name}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {formatDay(a.date, language, { weekday: 'short', day: 'numeric', month: 'short' })} · {prettySlot(a.slot)}
            {active && isPast && <span className="ml-2 font-semibold text-amber-700 dark:text-amber-300">{t('doctorVisits.datePassed')}</span>}
          </p>
        </div>
        <AppointmentBadge appointment={a} />
      </div>

      {a.symptomsNote && (
        <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('doctorVisits.patientNote')}</p>
          <p className="mt-1 text-slate-800 dark:text-slate-200">{a.symptomsNote}</p>
        </div>
      )}

      {a.patient?.phone && (
        <a href={`tel:+91${a.patient.phone}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          <Icon name="phone" className="h-4 w-4" />
          +91 {a.patient.phone}
        </a>
      )}
      {a.status === 'requested' && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('doctorVisits.phoneAfterAccept')}</p>}

      {a.referredToHospital && a.doctorNote && <p className="mt-3 text-sm text-red-800 dark:text-red-300">“{a.doctorNote}”</p>}
      {a.status === 'cancelled' && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {a.cancelledBy === 'patient' ? t('doctorVisits.cancelledByPatient') : t('doctorVisits.cancelledByYou')}
          {a.cancelReason && <span className="block text-slate-500 dark:text-slate-400">“{a.cancelReason}”</span>}
        </p>
      )}

      {active && !mode && (
        <div className="mt-4 flex flex-wrap gap-2">
          {a.status === 'requested' && (
            <button type="button" onClick={() => run('accept')} disabled={busy} className={`${btn.primary} ${btn.sm}`}>
              {busy ? <Spinner className="h-4 w-4" /> : <Icon name="checkCircle" className="h-4 w-4" />}
              {t('doctorVisits.accept')}
            </button>
          )}
          {a.status === 'accepted' && (
            <button
              type="button"
              onClick={() => run('complete')}
              disabled={busy || !canComplete}
              title={canComplete ? undefined : t('doctorVisits.completeLater')}
              className={`${btn.primary} ${btn.sm}`}
            >
              {busy ? <Spinner className="h-4 w-4" /> : <Icon name="check" className="h-4 w-4" />}
              {t('doctorVisits.complete')}
            </button>
          )}
          <button type="button" onClick={() => setMode('refer')} className={`${btn.secondary} ${btn.sm} border-red-300 dark:border-red-800 text-red-700 dark:text-red-400`}>
            <Icon name="alert" className="h-4 w-4" />
            {t('doctorVisits.refer')}
          </button>
          <button type="button" onClick={() => setMode('cancel')} className={`${btn.ghost} ${btn.sm}`}>
            {t('doctorVisits.cancel')}
          </button>
        </div>
      )}

      {mode && (
        <div className="mt-4 space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <TextAreaField
            id={`reason-${a.id}`}
            rows={2}
            maxLength={300}
            label={mode === 'refer' ? t('doctorVisits.referLabel') : t('doctorVisits.cancelLabel')}
            placeholder={mode === 'refer' ? t('doctorVisits.referPlaceholder') : t('doctorVisits.cancelPlaceholder')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => run(mode, reason.trim())}
              disabled={busy || (mode === 'cancel' && !reason.trim())}
              className={`${btn.danger} ${btn.sm}`}
            >
              {busy && <Spinner className="h-4 w-4" />}
              {mode === 'refer' ? t('doctorVisits.confirmRefer') : t('doctorVisits.confirmCancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode(null);
                setReason('');
              }}
              className={`${btn.secondary} ${btn.sm}`}
            >
              {t('common.back')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
    </article>
  );
}

export default function DoctorAppointments() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('requests');

  const load = useCallback(
    () =>
      api
        .get('/appointments/doctor')
        .then(({ data: response }) => setData(response))
        .catch(setError),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, action, reason) => {
    await api.patch(`/appointments/${id}`, { action, reason: reason || undefined });
    await load();
  };

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(error, t)}</Alert>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const all = data.appointments;
  const shown = all.filter(TABS[tab]);
  if (tab === 'past') shown.reverse(); // newest first

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('doctorVisits.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('doctorVisits.subtitle')}</p>

        {data.verificationStatus !== 'verified' && (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center">
            <p className="flex-1">{t('doctorVisits.notVerified')}</p>
            <Link
              to={data.verificationStatus ? '/doctor/status' : '/doctor/apply'}
              className={`${btn.primary} ${btn.sm} shrink-0`}
            >
              {data.verificationStatus ? t('doctorVisits.seeStatus') : t('dashboard.actions.doctor.0')}
            </Link>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-700/70 p-1">
          {Object.keys(TABS).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className={`h-10 rounded-lg text-sm font-semibold ${tab === name ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow' : 'text-slate-600 dark:text-slate-400'}`}
            >
              {t(`doctorVisits.tabs.${name}`)} ({all.filter(TABS[name]).length})
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {shown.length === 0 ? (
            <div className={`${card} p-8 text-center`}>
              <Icon name="calendar" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600 dark:text-slate-400">{t(`doctorVisits.empty.${tab}`)}</p>
            </div>
          ) : (
            shown.map((a) => <VisitCard key={a.id} appointment={a} onAction={act} />)
          )}
        </div>
      </div>
    </div>
  );
}
