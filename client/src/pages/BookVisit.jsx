import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import RedFlagCheck, { EmergencyPanel } from '../components/RedFlagCheck';
import TextAreaField from '../components/TextAreaField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { todayIST, nowTimeIST, addDays, weekdayOf, formatDay, sessionsOn, prettySlot } from '../utils/date';

const DAYS_AHEAD = 14; // same as BOOKING_DAYS_AHEAD on the server

export default function BookVisit() {
  const { doctorId } = useParams();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [step, setStep] = useState('safety'); // safety -> details (or emergency)

  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/doctors/${doctorId}`)
      .then(({ data }) => active && setDoctor(data.doctor))
      .catch((err) => active && setLoadError(err));
    return () => {
      active = false;
    };
  }, [doctorId]);

  // Days in the next two weeks when this clinic is open (with sessions not yet over)
  const days = useMemo(() => {
    if (!doctor) return [];
    const today = todayIST();
    const now = nowTimeIST();
    const list = [];
    for (let i = 0; i < DAYS_AHEAD; i += 1) {
      const d = addDays(today, i);
      const sessions = sessionsOn(doctor.timings, weekdayOf(d)).filter((s) => d !== today || s.split('-')[1] > now);
      if (sessions.length) list.push({ date: d, sessions, offset: i });
    }
    return list;
  }, [doctor]);

  const chosenDay = days.find((d) => d.date === date);

  const submit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/appointments', {
        doctorId,
        date,
        slot,
        symptomsNote: note.trim(),
        redFlagChecked: true,
        redFlags: [],
      });
      navigate('/appointments', { replace: true, state: { justBooked: true } });
    } catch (err) {
      if (err.response?.data?.code === 'RED_FLAG') setStep('emergency');
      else setError(getErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  // ----- screens before the booking form -----
  if (!user.phoneVerified) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className={`${card} p-8 text-center`}>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
            <Icon name="smartphone" className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('booking.verifyFirst.title')}</h1>
          <p className="mt-2 text-slate-600">{t('booking.verifyFirst.desc')}</p>
          <Link to="/verify" className={`${btn.primary} ${btn.md} mt-6`}>
            {t('verify.banner.button')}
          </Link>
        </div>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(loadError, t)}</Alert>
      </div>
    );
  }
  if (!doctor) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const dayLabel = (day) =>
    day.offset === 0 ? t('booking.today') : day.offset === 1 ? t('booking.tomorrow') : formatDay(day.date, language, { weekday: 'short' });

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link
          to={`/doctors/${doctorId}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('booking.backToProfile')}
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{t('booking.title')}</h1>
        <p className="mt-1 text-slate-600">
          Dr. {doctor.name} · {t(`specialties.${doctor.specialty}`)} · ₹{doctor.fee}
        </p>

        {/* Two simple steps */}
        <ol className="mt-5 flex gap-2 text-sm font-semibold">
          {['safety', 'details'].map((name, index) => {
            const current = step === name || (step === 'emergency' && name === 'safety');
            const done = name === 'safety' && step === 'details';
            return (
              <li
                key={name}
                className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2 ${
                  current ? 'bg-emerald-600 text-white' : done ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-500'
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

        <div className={`${card} mt-4 p-6 sm:p-8`}>
          {step === 'safety' && <RedFlagCheck onPass={() => setStep('details')} />}

          {step === 'emergency' && <EmergencyPanel onBack={() => setStep('safety')} />}

          {step === 'details' && (
            <div className="space-y-7">
              {/* Day */}
              <section>
                <h2 className="font-semibold text-slate-900">{t('booking.chooseDay')}</h2>
                {days.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600">{t('booking.noDays')}</p>
                ) : (
                  <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2">
                    {days.map((day) => {
                      const selected = day.date === date;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setDate(day.date);
                            setSlot(day.sessions.length === 1 ? day.sessions[0] : '');
                          }}
                          className={`flex w-20 shrink-0 flex-col items-center rounded-2xl border-2 px-2 py-3 transition ${
                            selected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300'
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

              {/* Session */}
              {chosenDay && (
                <section>
                  <h2 className="font-semibold text-slate-900">{t('booking.chooseTime')}</h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {chosenDay.sessions.map((session) => (
                      <button
                        key={session}
                        type="button"
                        aria-pressed={slot === session}
                        onClick={() => setSlot(session)}
                        className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold transition ${
                          slot === session ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300'
                        }`}
                      >
                        <Icon name="clock" className="h-4 w-4" />
                        {prettySlot(session)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{t('booking.sessionHint')}</p>
                </section>
              )}

              {/* Note */}
              {slot && (
                <>
                  <TextAreaField
                    id="symptomsNote"
                    label={t('booking.noteLabel')}
                    hint={t('booking.noteHint')}
                    value={note}
                    maxLength={500}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('booking.notePlaceholder')}
                  />

                  <section className="rounded-2xl bg-slate-50 p-5">
                    <h2 className="font-semibold text-slate-900">{t('booking.summary')}</h2>
                    <dl className="mt-3 space-y-2 text-sm">
                      {[
                        [t('booking.doctor'), `Dr. ${doctor.name}`],
                        [t('booking.clinic'), doctor.clinic ? `${doctor.clinic.name}, ${doctor.clinic.address}` : '—'],
                        [t('booking.when'), `${formatDay(date, language, { weekday: 'long', day: 'numeric', month: 'long' })}, ${prettySlot(slot)}`],
                        [t('booking.fee'), t('booking.payAtClinic', { fee: doctor.fee })],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4">
                          <dt className="text-slate-500">{label}</dt>
                          <dd className="text-right font-medium text-slate-900">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>

                  <Alert>{error}</Alert>
                  <button type="button" onClick={submit} disabled={submitting} className={`${btn.primary} ${btn.lg} w-full`}>
                    {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="calendar" className="h-5 w-5" />}
                    {t('booking.confirm')}
                  </button>
                  <p className="text-center text-xs text-slate-500">{t('booking.afterConfirm')}</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
