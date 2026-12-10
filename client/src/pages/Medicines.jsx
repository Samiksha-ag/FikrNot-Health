import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import RedFlagCheck, { EmergencyScreen } from '../components/RedFlagCheck';
import { VerifyPhoneCard } from '../components/booking/BookingParts';
import LocationBar from '../components/search/LocationBar';
import ImagePicker from '../components/ImagePicker';
import TextAreaField from '../components/TextAreaField';
import DemoBadge from '../components/DemoBadge';
import StatusBadge from '../components/StatusBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import useSearchLocation from '../hooks/useSearchLocation';

// Order medicines: danger-sign check -> where to deliver -> prescription photo -> send.
// The request goes to the nearby VERIFIED stores that deliver here; they send prices and the
// patient picks one on the next page. No AI reads the prescription: only the store's pharmacist.

// Demo orders: a sample prescription drawing and a made-up address (the server uses the same sample)
const SAMPLE_PRESCRIPTION_URL = '/demo/prescription.svg';
const DEMO_ADDRESS = 'Demo address, Connaught Place, New Delhi';

// Real patients see real stores, demo patients see demo stores (the server enforces it too)
function StoresNearby({ stores, loading, usable, isDemoUser }) {
  const { t } = useLanguage();
  const { demoLogin } = useAuth();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Spinner className="h-4 w-4" /> {t('medicines.findingStores')}
      </p>
    );
  }

  if (!stores.length) {
    return (
      <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200" data-no-stores>
        <p className="font-semibold">{t('medicines.noStores.title')}</p>
        <p className="mt-1">{t('medicines.noStores.desc')}</p>
      </div>
    );
  }

  // Only demo stores here and this is a real patient: offer the one-click demo instead of a dead end
  if (!usable.length) {
    const tryDemo = async () => {
      setSwitching(true);
      setError('');
      try {
        await demoLogin('patient');
      } catch (err) {
        setError(getErrorMessage(err, t));
        setSwitching(false);
      }
    };
    return (
      <div className="space-y-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200" data-demo-stores-only>
        <p className="font-semibold">{t(isDemoUser ? 'medicines.onlyReal.title' : 'medicines.onlyDemo.title')}</p>
        <p>{t(isDemoUser ? 'medicines.onlyReal.desc' : 'medicines.onlyDemo.desc')}</p>
        {!isDemoUser && (
          <button type="button" onClick={tryDemo} disabled={switching} className={`${btn.primary} ${btn.sm}`}>
            {switching ? <Spinner className="h-4 w-4" /> : <Icon name="play" className="h-4 w-4" />}
            {t('demoLogin.mismatch.tryDemo')}
          </button>
        )}
        <Alert>{error}</Alert>
      </div>
    );
  }

  return (
    <div data-stores-nearby={usable.length}>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {t(usable.length === 1 ? 'medicines.storesOne' : 'medicines.storesMany', { count: usable.length })}
      </p>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
        {usable.slice(0, 5).map((store) => (
          <li key={store.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900 dark:text-slate-100">{store.name}</span>
              <span className="text-slate-500 dark:text-slate-400">{t('search.kmAway', { km: store.distanceKm })}</span>
            </span>
            {store.isDemo ? <DemoBadge /> : <StatusBadge status="verified" />}
          </li>
        ))}
      </ul>
      {usable.length > 5 && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('medicines.firstFive')}</p>}
    </div>
  );
}

export default function Medicines() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useSearchLocation(t);
  const { origin } = location;

  const [step, setStep] = useState('safety'); // safety -> details (or emergency)
  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storesError, setStoresError] = useState('');
  const [prescription, setPrescription] = useState([]);
  const isDemo = Boolean(user.isDemo);
  // Demo: the shared demo store sees this address, so start with a made-up one
  const [address, setAddress] = useState(() => (isDemo ? DEMO_ADDRESS : ''));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  // Which verified stores deliver to the chosen spot
  useEffect(() => {
    let active = true;
    setStoresLoading(true);
    setStoresError('');
    api
      .get('/medicine-orders/stores-nearby', { params: { lat: origin.lat, lng: origin.lng } })
      .then(({ data }) => active && setStores(data.stores))
      .catch((err) => active && setStoresError(getErrorMessage(err, t)))
      .finally(() => active && setStoresLoading(false));
    return () => {
      active = false;
    };
  }, [origin.lat, origin.lng, t]);

  const usable = stores.filter((store) => Boolean(store.isDemo) === Boolean(user.isDemo));

  const submit = async (event) => {
    event.preventDefault();
    const bad = {};
    if (!isDemo && !prescription.length) bad.prescription = t('medicines.errors.prescription');
    if (address.trim().length < 10) bad.deliveryAddress = t('medicines.errors.address');
    setErrors(bad);
    if (Object.keys(bad).length) return;

    const data = new FormData();
    data.append('deliveryAddress', address.trim());
    data.append('latitude', origin.lat);
    data.append('longitude', origin.lng);
    if (note.trim()) data.append('note', note.trim());
    data.append('redFlagChecked', 'true');
    data.append('redFlags', '[]');
    if (!isDemo) data.append('prescription', prescription[0]); // demo orders use the sample prescription

    setSubmitting(true);
    setError('');
    setProgress(0);
    try {
      const { data: response } = await api.post('/medicine-orders', data, {
        timeout: 120000, // a photo on a slow mobile connection can take a while
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate(`/medicines/orders/${response.order.id}`, { replace: true, state: { justOrdered: response.order.storesAsked } });
    } catch (err) {
      if (err.response?.data?.code === 'RED_FLAG') {
        setStep('emergency');
        return;
      }
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user.phoneVerified) return <VerifyPhoneCard />;
  // Danger signs: the whole page becomes the emergency screen
  if (step === 'emergency') return <EmergencyScreen onBack={() => setStep('safety')} />;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('medicines.title')}</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{t('medicines.subtitle')}</p>
          </div>
          <Link to="/medicines/orders" className={`${btn.secondary} ${btn.sm}`}>
            <Icon name="list" className="h-4 w-4" />
            {t('medicines.myOrders')}
          </Link>
        </div>

        {/* How it works, in three short steps */}
        <ol className="mt-5 grid gap-2 sm:grid-cols-3">
          {[
            ['camera', t('medicines.how.upload')],
            ['tag', t('medicines.how.prices')],
            ['truck', t('medicines.how.choose')],
          ].map(([icon, text], index) => (
            <li key={icon} className={`${card} flex items-center gap-3 p-3 text-sm text-slate-700 dark:text-slate-300`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <Icon name={icon} className="h-4 w-4" />
              </span>
              <span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{index + 1}. </span>
                {text}
              </span>
            </li>
          ))}
        </ol>

        <div className={`${card} mt-5 p-6 sm:p-8`}>
          {step === 'safety' && (
            <>
              <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">{t('medicines.safetyIntro')}</p>
              <RedFlagCheck onPass={() => setStep('details')} onEmergency={() => setStep('emergency')} />
            </>
          )}

          {step === 'details' && (
            <form onSubmit={submit} noValidate className="space-y-6" data-medicine-form>
              <section className="space-y-3">
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('medicines.whereTitle')}</h2>
                <LocationBar location={location} label={t('medicines.deliverNear')} />
                {storesError ? <Alert>{storesError}</Alert> : <StoresNearby stores={stores} loading={storesLoading} usable={usable} isDemoUser={Boolean(user.isDemo)} />}
              </section>

              {usable.length > 0 && (
                <>
                  {isDemo ? (
                    // The demo store account is shared and public, so demo orders never carry a real prescription
                    <div className="space-y-2" data-sample-prescription>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('medicines.prescriptionLabel')}</p>
                      <div className="flex gap-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3">
                        <img src={SAMPLE_PRESCRIPTION_URL} alt={t('medicines.demoSample.alt')} className="h-28 w-20 shrink-0 rounded-lg border border-amber-200 dark:border-amber-800 bg-white object-cover" />
                        <p className="text-sm text-amber-900 dark:text-amber-200">{t('medicines.demoSample.text')}</p>
                      </div>
                    </div>
                  ) : (
                    <ImagePicker
                      id="prescription"
                      label={t('medicines.prescriptionLabel')}
                      hint={t('medicines.prescriptionHint')}
                      files={prescription}
                      onChange={(value) => {
                        setPrescription(value);
                        setErrors((prev) => ({ ...prev, prescription: undefined }));
                      }}
                      error={errors.prescription}
                      capture="environment"
                    />
                  )}
                  <TextAreaField
                    id="deliveryAddress"
                    label={t('medicines.addressLabel')}
                    hint={isDemo ? t('medicines.demoSample.addressHint') : t('medicines.addressHint')}
                    placeholder={t('apply.clinic.addressPlaceholder')}
                    value={address}
                    maxLength={300}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                    }}
                    error={errors.deliveryAddress}
                  />
                  <TextAreaField
                    id="note"
                    rows={2}
                    label={t('medicines.noteLabel')}
                    placeholder={t('medicines.notePlaceholder')}
                    value={note}
                    maxLength={300}
                    onChange={(e) => setNote(e.target.value)}
                  />

                  {/* The rules, before anything is sent */}
                  <ul className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-700 dark:text-slate-300">
                    {t('medicines.rules').map((rule) => (
                      <li key={rule} className="flex gap-2">
                        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        {rule}
                      </li>
                    ))}
                  </ul>

                  <Alert>{error}</Alert>
                  {submitting && progress > 0 && progress < 100 && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t('medicines.uploading', { progress })}</p>
                  )}
                  <button type="submit" disabled={submitting} className={`${btn.primary} ${btn.lg} w-full`}>
                    {submitting ? <Spinner className="h-5 w-5" /> : <Icon name="pill" className="h-5 w-5" />}
                    {t(Math.min(usable.length, 5) === 1 ? 'medicines.sendOne' : 'medicines.sendMany', { count: Math.min(usable.length, 5) })}
                  </button>
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('medicines.afterSend')}</p>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
