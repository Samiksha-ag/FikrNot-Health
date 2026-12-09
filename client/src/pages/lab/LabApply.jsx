import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import FormField from '../../components/FormField';
import TextAreaField from '../../components/TextAreaField';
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
import { MAX_LAB_PHOTOS } from '../../constants/lab';

// Which fields live on which step (used to jump back to a step that has an error)
const STEP_FIELDS = [
  ['name', 'address', 'latitude', 'longitude', 'timings', 'labPhotos'],
  ['registrationNumber', 'registeredWith', 'nablAccredited', 'nablCertificateNumber', 'registrationCertificate', 'addressProof'],
  ['consent'],
];
const STEP_ICONS = ['flask', 'fileCheck', 'shieldCheck'];
const LAST_STEP = STEP_FIELDS.length - 1;

const EMPTY_FORM = {
  name: '',
  address: '',
  timings: [{ day: 'Mon', open: '08:00', close: '14:00' }],
  registrationNumber: '',
  registeredWith: '',
  nablAccredited: false,
  nablCertificateNumber: '',
};
const EMPTY_FILES = { registrationCertificate: [], addressProof: [], labPhotos: [] };

// Fill the form again from a rejected application (files must be uploaded again)
const prefillFrom = (application) => ({
  ...EMPTY_FORM,
  name: application.name || '',
  address: application.address || '',
  timings: application.timings?.length ? application.timings : EMPTY_FORM.timings,
  registrationNumber: application.registrationNumber || '',
  registeredWith: application.registeredWith || '',
  nablAccredited: Boolean(application.nablAccredited),
  nablCertificateNumber: application.nablCertificateNumber || '',
});

// Fields on this step that are not filled in correctly (the server checks everything again)
const invalidFields = (step, { form, files, pin, consent }) => {
  const bad = [];
  if (step === 0) {
    if (form.name.trim().length < 2) bad.push('name');
    if (form.address.trim().length < 10) bad.push('address');
    if (!pin) bad.push('latitude');
    if (!timingsAreValid(form.timings)) bad.push('timings');
    if (!files.labPhotos.length) bad.push('labPhotos');
  }
  if (step === 1) {
    if (!/^[A-Za-z0-9/ .-]{3,50}$/.test(form.registrationNumber.trim())) bad.push('registrationNumber');
    if (form.registeredWith.trim().length < 3) bad.push('registeredWith');
    if (form.nablAccredited && !/^[A-Za-z0-9/-]{1,30}$/.test(form.nablCertificateNumber.trim())) {
      bad.push('nablCertificateNumber');
    }
    if (!files.registrationCertificate.length) bad.push('registrationCertificate');
    if (!files.addressProof.length) bad.push('addressProof');
  }
  if (step === LAST_STEP && !consent) bad.push('consent');
  return bad;
};

export default function LabApply() {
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
  const [photoGps, setPhotoGps] = useState(null); // where the phone was when lab photos were added
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  // Already applied? Go to the status page. Rejected before? Pre-fill the form.
  useEffect(() => {
    let active = true;
    api
      .get('/labs/application/me')
      .then(({ data }) => {
        if (!active) return;
        const application = data.application;
        if (application && application.verificationStatus !== 'rejected') {
          navigate('/lab/status', { replace: true });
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

  // Record where the phone is when lab photos are added (the admin compares it with the map pin)
  const updateLabPhotos = (value) => {
    if (value.length > files.labPhotos.length) capturePhotoGps(setPhotoGps);
    updateFiles('labPhotos', value);
  };

  const messagesFor = (fields) => Object.fromEntries(fields.map((field) => [field, t(`labApply.errors.${field}`)]));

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
    data.append('registrationNumber', form.registrationNumber.trim());
    data.append('registeredWith', form.registeredWith.trim());
    data.append('nablAccredited', form.nablAccredited ? 'true' : 'false');
    if (form.nablAccredited) data.append('nablCertificateNumber', form.nablCertificateNumber.trim());
    if (photoGps) {
      data.append('photoLatitude', photoGps.lat);
      data.append('photoLongitude', photoGps.lng);
    }
    data.append('registrationCertificate', files.registrationCertificate[0]);
    data.append('addressProof', files.addressProof[0]);
    files.labPhotos.forEach((photo) => data.append('labPhotos', photo));

    setSubmitting(true);
    setServerError('');
    setProgress(0);
    try {
      await api.post('/labs/application', data, {
        timeout: 180000, // photos on a slow mobile connection can take a while
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate('/lab/status', { replace: true, state: { justApplied: true } });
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
  if (!isFullyVerified(user)) return <VerifyFirstCard desc={t('labApply.verifyFirst')} />;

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

  const stepNames = t('labApply.steps');

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('labApply.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('labApply.subtitle')}</p>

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

          {/* Step 1: the lab and where it is */}
          {step === 0 && (
            <div>
              <SectionTitle title={t('labApply.details.title')} desc={t('labApply.details.desc')} />
              <div className="space-y-6">
                <FormField
                  id="name"
                  label={t('labApply.details.name')}
                  placeholder={t('labApply.details.namePlaceholder')}
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={errors.name}
                />
                <TextAreaField
                  id="address"
                  label={t('labApply.details.address')}
                  placeholder={t('apply.clinic.addressPlaceholder')}
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                  error={errors.address}
                />
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('labApply.details.pin')}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t('labApply.details.pinHint')}</p>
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
                  label={t('labApply.details.timings')}
                  timings={form.timings}
                  onChange={(value) => update('timings', value)}
                  error={errors.timings}
                  defaultRow={{ open: '08:00', close: '14:00' }}
                />
                <ImagePicker
                  id="labPhotos"
                  label={t('labApply.details.photos')}
                  hint={t('labApply.details.photosHint')}
                  files={files.labPhotos}
                  onChange={updateLabPhotos}
                  error={errors.labPhotos}
                  max={MAX_LAB_PHOTOS}
                  capture="environment"
                />
                {files.labPhotos.length > 0 && (
                  <p className={`-mt-3 text-xs ${photoGps ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {photoGps ? t('labApply.details.gpsSaved') : t('apply.clinic.gpsMissing')}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step 2: registration and documents */}
          {step === 1 && (
            <div>
              <SectionTitle title={t('labApply.registration.title')} desc={t('labApply.registration.desc')} />
              <div className="mb-6 flex gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                <Icon name="shieldCheck" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>{t('labApply.registration.privacy')}</p>
              </div>
              <div className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="registrationNumber"
                    label={t('labApply.registration.number')}
                    hint={t('labApply.registration.numberHint')}
                    value={form.registrationNumber}
                    onChange={(e) => update('registrationNumber', e.target.value)}
                    error={errors.registrationNumber}
                    autoComplete="off"
                  />
                  <FormField
                    id="registeredWith"
                    label={t('labApply.registration.registeredWith')}
                    hint={t('labApply.registration.registeredWithHint')}
                    value={form.registeredWith}
                    onChange={(e) => update('registeredWith', e.target.value)}
                    error={errors.registeredWith}
                  />
                </div>

                {/* NABL: optional quality accreditation */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                  <label className="flex cursor-pointer gap-3">
                    <input
                      id="nablAccredited"
                      type="checkbox"
                      checked={form.nablAccredited}
                      onChange={(e) => {
                        update('nablAccredited', e.target.checked);
                        clearError('nablCertificateNumber');
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{t('labApply.registration.nabl')}</span>
                      <span className="block text-sm text-slate-500 dark:text-slate-400">{t('labApply.registration.nablHint')}</span>
                    </span>
                  </label>
                  {form.nablAccredited && (
                    <div className="mt-4 max-w-xs">
                      <FormField
                        id="nablCertificateNumber"
                        label={t('labApply.registration.nablNumber')}
                        placeholder="MC-1234"
                        value={form.nablCertificateNumber}
                        onChange={(e) => update('nablCertificateNumber', e.target.value)}
                        error={errors.nablCertificateNumber}
                        autoComplete="off"
                      />
                    </div>
                  )}
                </div>

                <ImagePicker
                  id="registrationCertificate"
                  label={t('labApply.registration.certificate')}
                  hint={t('labApply.registration.certificateHint')}
                  files={files.registrationCertificate}
                  onChange={(value) => updateFiles('registrationCertificate', value)}
                  error={errors.registrationCertificate}
                />
                <ImagePicker
                  id="addressProof"
                  label={t('labApply.registration.addressProof')}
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
                    [t('labApply.details.name'), form.name],
                    [t('labApply.details.address'), form.address],
                    [
                      t('labApply.details.timings'),
                      form.timings.map((row) => `${t(`days.${row.day}`)} ${row.open}–${row.close}`).join(', '),
                    ],
                    [t('apply.review.documents'), t('apply.review.filesCount', { count: files.labPhotos.length })],
                  ]}
                />
                <ReviewBlock
                  title={stepNames[1]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(1)}
                  rows={[
                    [t('labApply.registration.number'), form.registrationNumber.toUpperCase()],
                    [t('labApply.registration.registeredWith'), form.registeredWith],
                    [
                      t('labApply.registration.nabl'),
                      form.nablAccredited ? `${t('common.yes')} (${form.nablCertificateNumber})` : t('common.no'),
                    ],
                    [
                      t('apply.review.documents'),
                      t('apply.review.filesCount', {
                        count: files.registrationCertificate.length + files.addressProof.length,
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
                  text={t('labApply.consent')}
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
