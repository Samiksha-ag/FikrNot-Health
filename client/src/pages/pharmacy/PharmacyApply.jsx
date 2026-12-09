import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import FormField from '../../components/FormField';
import TextAreaField from '../../components/TextAreaField';
import SelectField from '../../components/SelectField';
import ImagePicker from '../../components/ImagePicker';
import MapPicker from '../../components/MapPicker';
import {
  SectionTitle,
  Stepper,
  ReviewBlock,
  TimingsEditor,
  UploadProgress,
  VerifyFirstCard,
  ConsentBox,
} from '../../components/apply/ApplyParts';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useAuth from '../../hooks/useAuth';
import useLanguage from '../../hooks/useLanguage';
import { isFullyVerified } from '../../utils/verification';
import { timingsAreValid, capturePhotoGps } from '../../utils/apply';
import { MAX_STORE_PHOTOS, DELIVERY_RADIUS_KM } from '../../constants/pharmacy';

// A medical store applies for verification: the shop, its drug licence and its registered pharmacist.
// Same 3-step pattern as the lab application.

// Which fields live on which step (used to jump back to a step that has an error)
const STEP_FIELDS = [
  ['name', 'address', 'latitude', 'longitude', 'timings', 'deliveryRadiusKm', 'storePhotos'],
  ['drugLicenceNumber', 'pharmacistName', 'pharmacistRegistrationNumber', 'pharmacyCouncil', 'drugLicence', 'pharmacistCertificate', 'addressProof'],
  ['consent'],
];
const STEP_ICONS = ['pill', 'fileCheck', 'shieldCheck'];
const LAST_STEP = STEP_FIELDS.length - 1;
const LICENCE = /^[A-Za-z0-9/ .()-]+$/;

const EMPTY_FORM = {
  name: '',
  address: '',
  timings: [{ day: 'Mon', open: '09:00', close: '21:00' }],
  deliveryRadiusKm: '3',
  drugLicenceNumber: '',
  pharmacistName: '',
  pharmacistRegistrationNumber: '',
  pharmacyCouncil: '',
};
const EMPTY_FILES = { drugLicence: [], pharmacistCertificate: [], addressProof: [], storePhotos: [] };

// Fill the form again from a rejected application (files must be uploaded again)
const prefillFrom = (application) => ({
  ...EMPTY_FORM,
  name: application.name || '',
  address: application.address || '',
  timings: application.timings?.length ? application.timings : EMPTY_FORM.timings,
  deliveryRadiusKm: String(application.deliveryRadiusKm || EMPTY_FORM.deliveryRadiusKm),
  drugLicenceNumber: application.drugLicenceNumber || '',
  pharmacistName: application.pharmacistName || '',
  pharmacistRegistrationNumber: application.pharmacistRegistrationNumber || '',
  pharmacyCouncil: application.pharmacyCouncil || '',
});

// Fields on this step that are not filled in correctly (the server checks everything again)
const invalidFields = (step, { form, files, pin, consent }) => {
  const bad = [];
  if (step === 0) {
    if (form.name.trim().length < 2) bad.push('name');
    if (form.address.trim().length < 10) bad.push('address');
    if (!pin) bad.push('latitude');
    if (!timingsAreValid(form.timings)) bad.push('timings');
    if (!DELIVERY_RADIUS_KM.includes(Number(form.deliveryRadiusKm))) bad.push('deliveryRadiusKm');
    if (!files.storePhotos.length) bad.push('storePhotos');
  }
  if (step === 1) {
    const licence = form.drugLicenceNumber.trim();
    if (licence.length < 3 || licence.length > 60 || !LICENCE.test(licence)) bad.push('drugLicenceNumber');
    if (form.pharmacistName.trim().length < 2) bad.push('pharmacistName');
    const reg = form.pharmacistRegistrationNumber.trim();
    if (reg.length < 2 || reg.length > 40 || !LICENCE.test(reg)) bad.push('pharmacistRegistrationNumber');
    if (form.pharmacyCouncil.trim().length < 3) bad.push('pharmacyCouncil');
    if (!files.drugLicence.length) bad.push('drugLicence');
    if (!files.pharmacistCertificate.length) bad.push('pharmacistCertificate');
    if (!files.addressProof.length) bad.push('addressProof');
  }
  if (step === LAST_STEP && !consent) bad.push('consent');
  return bad;
};

export default function PharmacyApply() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [previous, setPrevious] = useState(null); // a rejected application, if any

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState(EMPTY_FILES);
  const [pin, setPin] = useState(null);
  const [photoGps, setPhotoGps] = useState(null); // where the phone was when store photos were added
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  // Already applied? Go to the status page. Rejected before? Pre-fill the form.
  useEffect(() => {
    let active = true;
    api
      .get('/pharmacies/application/me')
      .then(({ data }) => {
        if (!active) return;
        const application = data.application;
        if (application && application.verificationStatus !== 'rejected') {
          navigate('/pharmacy/status', { replace: true });
          return;
        }
        if (application) {
          setPrevious(application);
          setForm(prefillFrom(application));
          setPin({ lat: application.latitude, lng: application.longitude });
        }
      })
      .catch((error) => active && setLoadError(error))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [navigate]);

  const clearError = (...fields) =>
    setErrors((prev) => {
      const next = { ...prev };
      fields.forEach((field) => delete next[field]);
      return next;
    });

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  const updateFiles = (field, value) => {
    setFiles((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  // Record where the phone is when shop photos are added (the admin compares it with the map pin)
  const updateStorePhotos = (value) => {
    if (value.length > files.storePhotos.length) capturePhotoGps(setPhotoGps);
    updateFiles('storePhotos', value);
  };

  const messagesFor = (fields) => Object.fromEntries(fields.map((field) => [field, t(`pharmacyApply.errors.${field}`)]));

  const goTo = (target) => {
    setStep(target);
    setServerError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    const bad = invalidFields(step, { form, files, pin, consent });
    if (bad.length) {
      setErrors(messagesFor(bad));
      return;
    }
    setErrors({});
    goTo(step + 1);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (step < LAST_STEP) return next();

    // Check every step once more before uploading
    for (let s = 0; s < STEP_FIELDS.length; s += 1) {
      const bad = invalidFields(s, { form, files, pin, consent });
      if (bad.length) {
        setErrors(messagesFor(bad));
        if (s !== step) goTo(s);
        return;
      }
    }

    const data = new FormData();
    data.append('name', form.name.trim());
    data.append('address', form.address.trim());
    data.append('latitude', pin.lat);
    data.append('longitude', pin.lng);
    data.append('timings', JSON.stringify(form.timings));
    data.append('deliveryRadiusKm', form.deliveryRadiusKm);
    data.append('drugLicenceNumber', form.drugLicenceNumber.trim());
    data.append('pharmacistName', form.pharmacistName.trim());
    data.append('pharmacistRegistrationNumber', form.pharmacistRegistrationNumber.trim());
    data.append('pharmacyCouncil', form.pharmacyCouncil.trim());
    if (photoGps) {
      data.append('photoLatitude', photoGps.lat);
      data.append('photoLongitude', photoGps.lng);
    }
    data.append('drugLicence', files.drugLicence[0]);
    data.append('pharmacistCertificate', files.pharmacistCertificate[0]);
    data.append('addressProof', files.addressProof[0]);
    files.storePhotos.forEach((photo) => data.append('storePhotos', photo));

    setSubmitting(true);
    setServerError('');
    setProgress(0);
    try {
      await api.post('/pharmacies/application', data, {
        timeout: 180000, // photos on a slow mobile connection can take a while
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate('/pharmacy/status', { replace: true, state: { justApplied: true } });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      setServerError(getErrorMessage(error, t));
      // Jump to the first step that has a problem
      const badStep = STEP_FIELDS.findIndex((fields) => fields.some((field) => fieldErrors[field]));
      if (badStep !== -1 && badStep !== step) goTo(badStep);
    } finally {
      setSubmitting(false);
    }
  };

  // ----- Screens before the form -----
  if (!isFullyVerified(user)) return <VerifyFirstCard desc={t('pharmacyApply.verifyFirst')} />;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner />
        {t('common.loading')}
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

  const stepNames = t('pharmacyApply.steps');

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('pharmacyApply.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('pharmacyApply.subtitle')}</p>

        {previous && (
          <div className="mt-5 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300">
            <p className="font-semibold">{t('apply.rejectedBefore')}</p>
            <p className="mt-1">
              {t('apply.reason')}: {previous.rejectionReason}
            </p>
          </div>
        )}

        <Stepper names={stepNames} icons={STEP_ICONS} step={step} />

        <form onSubmit={submit} noValidate className={`${card} mt-6 p-6 sm:p-8`}>
          <p className="mb-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            {t('apply.stepOf', { current: step + 1, total: stepNames.length })}
          </p>

          {/* Step 1: the store, where it is and how far it delivers */}
          {step === 0 && (
            <div>
              <SectionTitle title={t('pharmacyApply.details.title')} desc={t('pharmacyApply.details.desc')} />
              <div className="space-y-6">
                <FormField
                  id="name"
                  label={t('pharmacyApply.details.name')}
                  placeholder={t('pharmacyApply.details.namePlaceholder')}
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={errors.name}
                />
                <TextAreaField
                  id="address"
                  label={t('pharmacyApply.details.address')}
                  placeholder={t('apply.clinic.addressPlaceholder')}
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                  error={errors.address}
                />
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('pharmacyApply.details.pin')}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t('pharmacyApply.details.pinHint')}</p>
                  <MapPicker
                    value={pin}
                    onChange={(value) => {
                      setPin(value);
                      clearError('latitude', 'longitude');
                    }}
                    error={errors.latitude || errors.longitude}
                  />
                </div>
                <TimingsEditor
                  label={t('pharmacyApply.details.timings')}
                  timings={form.timings}
                  onChange={(value) => update('timings', value)}
                  error={errors.timings}
                  defaultRow={{ open: '09:00', close: '21:00' }}
                />
                <SelectField
                  id="deliveryRadiusKm"
                  label={t('pharmacyApply.details.radius')}
                  hint={t('pharmacyApply.details.radiusHint')}
                  options={DELIVERY_RADIUS_KM.map((km) => ({ value: String(km), label: t('pharmacyApply.details.radiusKm', { km }) }))}
                  value={form.deliveryRadiusKm}
                  onChange={(e) => update('deliveryRadiusKm', e.target.value)}
                  error={errors.deliveryRadiusKm}
                />
                <ImagePicker
                  id="storePhotos"
                  label={t('pharmacyApply.details.photos')}
                  hint={t('pharmacyApply.details.photosHint')}
                  files={files.storePhotos}
                  onChange={updateStorePhotos}
                  error={errors.storePhotos}
                  max={MAX_STORE_PHOTOS}
                  capture="environment"
                />
                {files.storePhotos.length > 0 && (
                  <p className={`-mt-3 text-xs ${photoGps ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {photoGps ? t('pharmacyApply.details.gpsSaved') : t('apply.clinic.gpsMissing')}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step 2: drug licence and the registered pharmacist */}
          {step === 1 && (
            <div>
              <SectionTitle title={t('pharmacyApply.licence.title')} desc={t('pharmacyApply.licence.desc')} />
              <div className="mb-6 flex gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                <Icon name="shieldCheck" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>{t('labApply.registration.privacy')}</p>
              </div>
              <div className="space-y-6">
                <FormField
                  id="drugLicenceNumber"
                  label={t('pharmacyApply.licence.number')}
                  hint={t('pharmacyApply.licence.numberHint')}
                  value={form.drugLicenceNumber}
                  onChange={(e) => update('drugLicenceNumber', e.target.value)}
                  error={errors.drugLicenceNumber}
                  autoComplete="off"
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="pharmacistName"
                    label={t('pharmacyApply.licence.pharmacistName')}
                    hint={t('pharmacyApply.licence.pharmacistNameHint')}
                    value={form.pharmacistName}
                    onChange={(e) => update('pharmacistName', e.target.value)}
                    error={errors.pharmacistName}
                  />
                  <FormField
                    id="pharmacistRegistrationNumber"
                    label={t('pharmacyApply.licence.pharmacistNumber')}
                    value={form.pharmacistRegistrationNumber}
                    onChange={(e) => update('pharmacistRegistrationNumber', e.target.value)}
                    error={errors.pharmacistRegistrationNumber}
                    autoComplete="off"
                  />
                </div>
                <FormField
                  id="pharmacyCouncil"
                  label={t('pharmacyApply.licence.council')}
                  placeholder={t('pharmacyApply.licence.councilPlaceholder')}
                  value={form.pharmacyCouncil}
                  onChange={(e) => update('pharmacyCouncil', e.target.value)}
                  error={errors.pharmacyCouncil}
                />
                <ImagePicker
                  id="drugLicence"
                  label={t('pharmacyApply.licence.licenceFile')}
                  hint={t('pharmacyApply.licence.licenceFileHint')}
                  files={files.drugLicence}
                  onChange={(value) => updateFiles('drugLicence', value)}
                  error={errors.drugLicence}
                />
                <ImagePicker
                  id="pharmacistCertificate"
                  label={t('pharmacyApply.licence.certificate')}
                  hint={t('pharmacyApply.licence.certificateHint')}
                  files={files.pharmacistCertificate}
                  onChange={(value) => updateFiles('pharmacistCertificate', value)}
                  error={errors.pharmacistCertificate}
                />
                <ImagePicker
                  id="addressProof"
                  label={t('pharmacyApply.licence.addressProof')}
                  hint={t('apply.clinic.addressProofHint')}
                  files={files.addressProof}
                  onChange={(value) => updateFiles('addressProof', value)}
                  error={errors.addressProof}
                />
              </div>
            </div>
          )}

          {/* Step 3: review + consent */}
          {step === LAST_STEP && (
            <div>
              <SectionTitle title={t('apply.review.title')} desc={t('apply.review.desc')} />
              <div className="space-y-4">
                <ReviewBlock
                  title={stepNames[0]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(0)}
                  rows={[
                    [t('pharmacyApply.details.name'), form.name],
                    [t('pharmacyApply.details.address'), form.address],
                    [
                      t('pharmacyApply.details.timings'),
                      form.timings.map((row) => `${t(`days.${row.day}`)} ${row.open}–${row.close}`).join(', '),
                    ],
                    [t('pharmacyApply.details.radius'), t('pharmacyApply.details.radiusKm', { km: form.deliveryRadiusKm })],
                    [t('apply.review.documents'), t('apply.review.filesCount', { count: files.storePhotos.length })],
                  ]}
                />
                <ReviewBlock
                  title={stepNames[1]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(1)}
                  rows={[
                    [t('pharmacyApply.licence.number'), form.drugLicenceNumber.toUpperCase()],
                    [t('pharmacyApply.licence.pharmacistName'), form.pharmacistName],
                    [t('pharmacyApply.licence.pharmacistNumber'), form.pharmacistRegistrationNumber.toUpperCase()],
                    [t('pharmacyApply.licence.council'), form.pharmacyCouncil],
                    [
                      t('apply.review.documents'),
                      t('apply.review.filesCount', {
                        count: files.drugLicence.length + files.pharmacistCertificate.length + files.addressProof.length,
                      }),
                    ],
                  ]}
                />
                <ConsentBox
                  checked={consent}
                  onChange={(value) => {
                    setConsent(value);
                    clearError('consent');
                  }}
                  text={t('pharmacyApply.consent')}
                  error={errors.consent}
                />
              </div>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <Alert>{serverError}</Alert>
            {submitting && <UploadProgress progress={progress} />}

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-6">
              {step > 0 ? (
                <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className={`${btn.secondary} ${btn.md}`}>
                  <Icon name="chevronLeft" className="h-4 w-4" />
                  {t('common.back')}
                </button>
              ) : (
                <span />
              )}
              {step < LAST_STEP ? (
                <button type="button" onClick={next} className={`${btn.primary} ${btn.md}`}>
                  {t('common.next')}
                  <Icon name="arrowRight" className="h-4 w-4" />
                </button>
              ) : (
                <button type="submit" disabled={submitting} className={`${btn.primary} ${btn.md}`}>
                  {submitting ? <Spinner className="h-4 w-4" /> : <Icon name="shieldCheck" className="h-4 w-4" />}
                  {t('apply.submit')}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
