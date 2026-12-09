import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import RedFlagCheck, { EmergencyScreen } from '../components/RedFlagCheck';
import { VerifyPhoneCard, BookingSteps, DaySessionPicker, BookingSummary } from '../components/booking/BookingParts';
import SelectField from '../components/SelectField';
import TextAreaField from '../components/TextAreaField';
import DemoMismatchCard from '../components/booking/DemoMismatchCard';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { openDays, formatDay, prettySlot } from '../utils/date';
import { reportTimeLabel } from '../utils/tests';
import { BOOKING_DAYS_AHEAD } from '../constants/search';

// Where the sample is taken: at the lab, or at the patient's home (if the lab offers it for this test)
function CollectionChoice({ value, onChange }) {
  const { t } = useLanguage();
  return (
    <section>
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('labBooking.where')}</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {[
          [false, 'flask', t('labBooking.atLab')],
          [true, 'mapPin', t('labBooking.atHome')],
        ].map(([home, icon, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === home}
            onClick={() => onChange(home)}
            className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold transition ${
              value === home ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700'
            }`}
          >
            <Icon name={icon} className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function BookLabTest() {
  const { labId } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [lab, setLab] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [step, setStep] = useState('safety'); // safety -> details (or emergency)

  const [testId, setTestId] = useState(params.get('test') || '');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [homeCollection, setHomeCollection] = useState(false);
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    api
      .get(`/labs/${labId}`)
      .then(({ data }) => active && setLab(data.lab))
      .catch((err) => active && setLoadError(err));
    return () => {
      active = false;
    };
  }, [labId]);

  const days = useMemo(() => (lab ? openDays(lab.timings, BOOKING_DAYS_AHEAD) : []), [lab]);
  const chosen = lab?.prices.find((p) => p.test.id === testId);
  const wantsHome = homeCollection && Boolean(chosen?.homeCollection);

  const submit = async () => {
    if (wantsHome && address.trim().length < 10) {
      setFieldErrors({ collectionAddress: t('labBooking.addressError') });
      return;
    }
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await api.post('/appointments/lab', {
        labId,
        testId,
        date,
        slot,
        homeCollection: wantsHome,
        collectionAddress: wantsHome ? address.trim() : undefined,
        symptomsNote: note.trim(),
        redFlagChecked: true,
        redFlags: [],
      });
      navigate('/appointments', { replace: true, state: { justBooked: 'lab' } });
    } catch (err) {
      if (err.response?.data?.code === 'RED_FLAG') setStep('emergency');
      else {
        setFieldErrors(getFieldErrors(err));
        setError(getErrorMessage(err, t));
      }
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
  if (!lab) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }
  // Demo providers are for demo patients only (and the other way round)
  if (Boolean(lab.isDemo) !== Boolean(user.isDemo)) return <DemoMismatchCard kind="lab" providerIsDemo={Boolean(lab.isDemo)} />;
  // Danger signs: the whole page becomes the emergency screen (no booking details around it)
  if (step === 'emergency') return <EmergencyScreen onBack={() => setStep('safety')} />;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link
          to={`/labs/${labId}${testId ? `?test=${testId}` : ''}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('labBooking.backToLab')}
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('labBooking.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          {lab.name}
          {chosen && ` · ${chosen.test.name} · ₹${chosen.price}`}
        </p>

        <BookingSteps step={step} />

        <div className={`${card} mt-4 p-6 sm:p-8`}>
          {step === 'safety' && <RedFlagCheck onPass={() => setStep('details')} onEmergency={() => setStep('emergency')} />}

          {step === 'details' && (
            <div className="space-y-7">
              {/* Which test */}
              <SelectField
                id="testId"
                label={t('labBooking.test')}
                placeholder={t('labBooking.chooseTest')}
                options={lab.prices.map((p) => ({ value: p.test.id, label: `${p.test.name} · ₹${p.price}` }))}
                value={chosen ? testId : ''}
                onChange={(e) => {
                  setTestId(e.target.value);
                  setHomeCollection(false);
                }}
              />

              {chosen && (
                <>
                  <DaySessionPicker
                    days={days}
                    date={date}
                    slot={slot}
                    onChange={(nextDate, nextSlot) => {
                      setDate(nextDate);
                      setSlot(nextSlot);
                    }}
                    sessionHint={t('labBooking.sessionHint')}
                  />

                  {slot && (
                    <>
                      {chosen.homeCollection && <CollectionChoice value={homeCollection} onChange={setHomeCollection} />}
                      {wantsHome && (
                        <TextAreaField
                          id="collectionAddress"
                          label={t('labBooking.address')}
                          hint={t('labBooking.addressHint')}
                          placeholder={t('apply.clinic.addressPlaceholder')}
                          value={address}
                          maxLength={300}
                          onChange={(e) => {
                            setAddress(e.target.value);
                            setFieldErrors({});
                          }}
                          error={fieldErrors.collectionAddress}
                        />
                      )}

                      <TextAreaField
                        id="symptomsNote"
                        label={t('labBooking.noteLabel')}
                        placeholder={t('labBooking.notePlaceholder')}
                        value={note}
                        maxLength={500}
                        onChange={(e) => setNote(e.target.value)}
                      />

                      <BookingSummary
                        rows={[
                          [t('labBooking.test'), chosen.test.name],
                          [t('labBooking.lab'), `${lab.name}, ${lab.address}`],
                          [t('booking.when'), `${formatDay(date, language, { weekday: 'long', day: 'numeric', month: 'long' })}, ${prettySlot(slot)}`],
                          [t('labBooking.where'), wantsHome ? t('labBooking.atHome') : t('labBooking.atLab')],
                          [t('tests.report'), reportTimeLabel(chosen.reportTimeHours, t)],
                          [t('tests.price'), t('labBooking.payAtLab', { price: chosen.price })],
                        ]}
                      />

                      <Alert>{error}</Alert>
                      <button type="button" onClick={submit} disabled={submitting} className={`${btn.primary} ${btn.lg} w-full`}>
                        {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="calendar" className="h-5 w-5" />}
                        {t('labBooking.confirm')}
                      </button>
                      <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('labBooking.afterConfirm')}</p>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
