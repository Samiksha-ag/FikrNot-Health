import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import RedFlagCheck, { EmergencyScreen } from '../components/RedFlagCheck';
import { VerifyPhoneCard, BookingSteps, DaySessionPicker, BookingSummary } from '../components/booking/BookingParts';
import TextAreaField from '../components/TextAreaField';
import DemoMismatchCard from '../components/booking/DemoMismatchCard';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { openDays, formatDay, prettySlot } from '../utils/date';
import { BOOKING_DAYS_AHEAD } from '../constants/search';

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
  const days = useMemo(() => (doctor ? openDays(doctor.timings, BOOKING_DAYS_AHEAD) : []), [doctor]);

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
  if (!user.phoneVerified) return <VerifyPhoneCard />;
  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(loadError, t)}</Alert>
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
  // Demo providers are for demo patients only (and the other way round)
  if (Boolean(doctor.isDemo) !== Boolean(user.isDemo)) return <DemoMismatchCard kind="doctor" providerIsDemo={Boolean(doctor.isDemo)} />;
  // Danger signs: the whole page becomes the emergency screen (no booking details around it)
  if (step === 'emergency') return <EmergencyScreen onBack={() => setStep('safety')} />;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link
          to={`/doctors/${doctorId}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('booking.backToProfile')}
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('booking.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Dr. {doctor.name} · {t(`specialties.${doctor.specialty}`)} · ₹{doctor.fee}
        </p>

        <BookingSteps step={step} />

        <div className={`${card} mt-4 p-6 sm:p-8`}>
          {step === 'safety' && <RedFlagCheck onPass={() => setStep('details')} onEmergency={() => setStep('emergency')} />}

          {step === 'details' && (
            <div className="space-y-7">
              <DaySessionPicker
                days={days}
                date={date}
                slot={slot}
                onChange={(nextDate, nextSlot) => {
                  setDate(nextDate);
                  setSlot(nextSlot);
                }}
                sessionHint={t('booking.sessionHint')}
              />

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

                  <BookingSummary
                    rows={[
                      [t('booking.doctor'), `Dr. ${doctor.name}`],
                      [t('booking.clinic'), doctor.clinic ? `${doctor.clinic.name}, ${doctor.clinic.address}` : '—'],
                      [t('booking.when'), `${formatDay(date, language, { weekday: 'long', day: 'numeric', month: 'long' })}, ${prettySlot(slot)}`],
                      [t('booking.fee'), t('booking.payAtClinic', { fee: doctor.fee })],
                    ]}
                  />

                  <Alert>{error}</Alert>
                  <button type="button" onClick={submit} disabled={submitting} className={`${btn.primary} ${btn.lg} w-full`}>
                    {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="calendar" className="h-5 w-5" />}
                    {t('booking.confirm')}
                  </button>
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('booking.afterConfirm')}</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
