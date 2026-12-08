import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import FormField from '../../components/FormField';
import SelectField from '../../components/SelectField';
import TextAreaField from '../../components/TextAreaField';
import ImagePicker from '../../components/ImagePicker';
import MapPicker from '../../components/MapPicker';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useAuth from '../../hooks/useAuth';
import useLanguage from '../../hooks/useLanguage';
import { isFullyVerified } from '../../utils/verification';
import {
  SPECIALTIES,
  DOCTOR_LANGUAGES,
  GENDERS,
  WEEK_DAYS,
  STATE_COUNCILS,
  MAX_CLINIC_PHOTOS,
} from '../../constants/doctor';

// Which fields live on which step (used to jump back to a step that has an error)
const STEP_FIELDS = [
  ['registrationNumber', 'stateCouncil', 'qualification', 'specialty', 'fee', 'gender', 'languages'],
  ['aadhaarLast4', 'maskedAadhaar', 'selfie'],
  ['clinicName', 'clinicAddress', 'latitude', 'longitude', 'timings', 'clinicPhotos', 'addressProof'],
  ['consent'],
];
const STEP_ICONS = ['stethoscope', 'idCard', 'clinic', 'fileCheck'];

const EMPTY_FORM = {
  registrationNumber: '',
  stateCouncil: '',
  qualification: '',
  specialty: '',
  fee: '',
  gender: '',
  languages: [],
  aadhaarLast4: '',
  clinicName: '',
  clinicAddress: '',
  timings: [{ day: 'Mon', open: '10:00', close: '13:00' }],
};
const EMPTY_FILES = { maskedAadhaar: [], selfie: [], addressProof: [], clinicPhotos: [] };

// Fill the form again from a rejected application (files must be uploaded again)
const prefillFrom = (application) => ({
  ...EMPTY_FORM,
  registrationNumber: application.registrationNumber || '',
  stateCouncil: application.stateCouncil || '',
  qualification: application.qualification || '',
  specialty: application.specialty || '',
  fee: application.fee != null ? String(application.fee) : '',
  gender: application.gender || '',
  languages: application.languages || [],
  aadhaarLast4: application.aadhaarLast4 || '',
  clinicName: application.clinic?.name || '',
  clinicAddress: application.clinic?.address || '',
  timings: application.timings?.length ? application.timings : EMPTY_FORM.timings,
});

// Returns the list of fields on this step that are not filled in correctly.
// The server checks everything again; this just gives quick feedback.
const invalidFields = (step, { form, files, pin, consent }) => {
  const bad = [];
  if (step === 0) {
    if (!/^[A-Za-z0-9/-]{3,30}$/.test(form.registrationNumber.trim())) bad.push('registrationNumber');
    if (!form.stateCouncil) bad.push('stateCouncil');
    if (form.qualification.trim().length < 2) bad.push('qualification');
    if (!form.specialty) bad.push('specialty');
    if (!/^\d+$/.test(form.fee) || Number(form.fee) > 5000) bad.push('fee');
    if (!form.gender) bad.push('gender');
    if (!form.languages.length) bad.push('languages');
  }
  if (step === 1) {
    if (!/^\d{4}$/.test(form.aadhaarLast4)) bad.push('aadhaarLast4');
    if (!files.maskedAadhaar.length) bad.push('maskedAadhaar');
    if (!files.selfie.length) bad.push('selfie');
  }
  if (step === 2) {
    if (form.clinicName.trim().length < 2) bad.push('clinicName');
    if (form.clinicAddress.trim().length < 10) bad.push('clinicAddress');
    if (!pin) bad.push('latitude');
    if (!form.timings.length || form.timings.some((row) => !row.open || !row.close || row.open >= row.close)) {
      bad.push('timings');
    }
    if (!files.clinicPhotos.length) bad.push('clinicPhotos');
    if (!files.addressProof.length) bad.push('addressProof');
  }
  if (step === 3 && !consent) bad.push('consent');
  return bad;
};

// Small building blocks used only on this page
function SectionTitle({ title, desc }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      {desc && <p className="mt-1 text-slate-600">{desc}</p>}
    </div>
  );
}

function ChoiceChips({ options, selected, onToggle, error, label }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.value)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition ${
                active
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400'
              }`}
            >
              {active && <Icon name="check" className="h-4 w-4" />}
              {option.label}
            </button>
          );
        })}
      </div>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </fieldset>
  );
}

function ReviewBlock({ title, onEdit, editLabel, rows }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <button type="button" onClick={onEdit} className="text-sm font-semibold text-emerald-700 hover:underline">
          {editLabel}
        </button>
      </div>
      <dl className="divide-y divide-slate-100 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function DoctorApply() {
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
  const [photoGps, setPhotoGps] = useState(null); // where the phone was when clinic photos were added
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  // Already applied? Go to the status page. Rejected before? Pre-fill the form.
  useEffect(() => {
    let active = true;
    api
      .get('/doctors/application/me')
      .then(({ data }) => {
        if (!active) return;
        const application = data.application;
        if (application && application.verificationStatus !== 'rejected') {
          navigate('/doctor/status', { replace: true });
          return;
        }
        if (application) {
          setPrevious(application);
          setForm(prefillFrom(application));
          if (application.clinic) setPin({ lat: application.clinic.latitude, lng: application.clinic.longitude });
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

  // When clinic photos are added, record where the phone is right now.
  // The admin compares this with the map pin (photos taken far away are suspicious).
  const updateClinicPhotos = (value) => {
    if (value.length > files.clinicPhotos.length && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (result) => setPhotoGps({ lat: result.coords.latitude, lng: result.coords.longitude }),
        () => {}, // location denied: photos still upload, the admin just checks them manually
        { enableHighAccuracy: true, timeout: 15000 }
      );
    }
    updateFiles('clinicPhotos', value);
  };

  const toggleLanguage = (language) =>
    update(
      'languages',
      form.languages.includes(language)
        ? form.languages.filter((l) => l !== language)
        : [...form.languages, language]
    );

  const updateTiming = (index, field, value) => {
    update(
      'timings',
      form.timings.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };
  const addTiming = () => {
    const usedDays = form.timings.map((row) => row.day);
    const nextDay = WEEK_DAYS.find((day) => !usedDays.includes(day)) || 'Mon';
    const last = form.timings[form.timings.length - 1];
    update('timings', [
      ...form.timings,
      { day: nextDay, open: last?.open || '10:00', close: last?.close || '13:00' },
    ]);
  };
  const removeTiming = (index) =>
    update(
      'timings',
      form.timings.filter((_, i) => i !== index)
    );

  const messagesFor = (fields) => Object.fromEntries(fields.map((field) => [field, t(`apply.errors.${field}`)]));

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
    if (step < 3) return next();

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
    data.append('registrationNumber', form.registrationNumber.trim());
    data.append('stateCouncil', form.stateCouncil);
    data.append('qualification', form.qualification.trim());
    data.append('specialty', form.specialty);
    data.append('fee', form.fee);
    data.append('gender', form.gender);
    data.append('languages', JSON.stringify(form.languages));
    data.append('aadhaarLast4', form.aadhaarLast4);
    data.append('clinicName', form.clinicName.trim());
    data.append('clinicAddress', form.clinicAddress.trim());
    data.append('latitude', pin.lat);
    data.append('longitude', pin.lng);
    data.append('timings', JSON.stringify(form.timings));
    if (photoGps) {
      data.append('photoLatitude', photoGps.lat);
      data.append('photoLongitude', photoGps.lng);
    }
    data.append('maskedAadhaar', files.maskedAadhaar[0]);
    data.append('selfie', files.selfie[0]);
    data.append('addressProof', files.addressProof[0]);
    files.clinicPhotos.forEach((photo) => data.append('clinicPhotos', photo));

    setSubmitting(true);
    setServerError('');
    setProgress(0);
    try {
      await api.post('/doctors/application', data, {
        timeout: 180000, // photos on a slow mobile connection can take a while
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate('/doctor/status', { replace: true, state: { justApplied: true } });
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
  if (!isFullyVerified(user)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className={`${card} p-8 text-center`}>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
            <Icon name="shieldCheck" className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('apply.verifyFirst.title')}</h1>
          <p className="mt-2 text-slate-600">{t('apply.verifyFirst.desc')}</p>
          <Link to="/verify" className={`${btn.primary} ${btn.md} mt-6`}>
            {t('apply.verifyFirst.button')}
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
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

  const stepNames = t('apply.steps');
  const specialtyOptions = SPECIALTIES.map((s) => ({ value: s, label: t(`specialties.${s}`) }));
  const councilOptions = STATE_COUNCILS.map((c) => ({ value: c, label: c }));

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{t('apply.title')}</h1>
        <p className="mt-1 text-slate-600">{t('apply.subtitle')}</p>

        {previous && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-semibold">{t('apply.rejectedBefore')}</p>
            <p className="mt-1">
              {t('apply.reason')}: {previous.rejectionReason}
            </p>
          </div>
        )}

        {/* Stepper */}
        <ol className="mt-6 grid grid-cols-4 gap-2">
          {stepNames.map((name, index) => {
            const done = index < step;
            const current = index === step;
            return (
              <li key={name} className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-full border-2 transition ${
                    done
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : current
                        ? 'border-emerald-600 bg-white text-emerald-700'
                        : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  <Icon name={done ? 'check' : STEP_ICONS[index]} className="h-5 w-5" />
                </span>
                <span className={`text-xs font-semibold sm:text-sm ${current ? 'text-slate-900' : 'text-slate-500'}`}>
                  {name}
                </span>
              </li>
            );
          })}
        </ol>

        <form onSubmit={submit} noValidate className={`${card} mt-6 p-6 sm:p-8`}>
          <p className="mb-1 text-sm font-semibold text-emerald-700">
            {t('apply.stepOf', { current: step + 1, total: stepNames.length })}
          </p>

          {/* Step 1: professional details */}
          {step === 0 && (
            <div>
              <SectionTitle title={t('apply.professional.title')} desc={t('apply.professional.desc')} />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  id="registrationNumber"
                  label={t('apply.professional.registrationNumber')}
                  hint={t('apply.professional.registrationHint')}
                  value={form.registrationNumber}
                  onChange={(e) => update('registrationNumber', e.target.value)}
                  error={errors.registrationNumber}
                  autoComplete="off"
                />
                <SelectField
                  id="stateCouncil"
                  label={t('apply.professional.stateCouncil')}
                  placeholder={t('apply.professional.chooseCouncil')}
                  options={councilOptions}
                  value={form.stateCouncil}
                  onChange={(e) => update('stateCouncil', e.target.value)}
                  error={errors.stateCouncil}
                />
                <FormField
                  id="qualification"
                  label={t('apply.professional.qualification')}
                  placeholder={t('apply.professional.qualificationPlaceholder')}
                  value={form.qualification}
                  onChange={(e) => update('qualification', e.target.value)}
                  error={errors.qualification}
                />
                <SelectField
                  id="specialty"
                  label={t('apply.professional.specialty')}
                  placeholder={t('apply.professional.chooseSpecialty')}
                  options={specialtyOptions}
                  value={form.specialty}
                  onChange={(e) => update('specialty', e.target.value)}
                  error={errors.specialty}
                />
                <FormField
                  id="fee"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="5000"
                  label={t('apply.professional.fee')}
                  hint={t('apply.professional.feeHint')}
                  value={form.fee}
                  onChange={(e) => update('fee', e.target.value)}
                  error={errors.fee}
                />
                <SelectField
                  id="gender"
                  label={t('apply.professional.gender')}
                  placeholder={t('apply.professional.chooseGender')}
                  options={GENDERS.map((g) => ({ value: g, label: t(`genders.${g}`) }))}
                  value={form.gender}
                  onChange={(e) => update('gender', e.target.value)}
                  error={errors.gender}
                />
              </div>
              <div className="mt-5">
                <ChoiceChips
                  label={t('apply.professional.languages')}
                  options={DOCTOR_LANGUAGES.map((l) => ({ value: l, label: l }))}
                  selected={form.languages}
                  onToggle={toggleLanguage}
                  error={errors.languages}
                />
              </div>
            </div>
          )}

          {/* Step 2: identity */}
          {step === 1 && (
            <div>
              <SectionTitle title={t('apply.identity.title')} desc={t('apply.identity.desc')} />
              <div className="mb-6 flex gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <Icon name="shieldCheck" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <p>{t('apply.identity.privacy')}</p>
              </div>
              <div className="space-y-6">
                <div className="max-w-xs">
                  <FormField
                    id="aadhaarLast4"
                    inputMode="numeric"
                    maxLength={4}
                    label={t('apply.identity.aadhaarLast4')}
                    hint={t('apply.identity.aadhaarLast4Hint')}
                    value={form.aadhaarLast4}
                    onChange={(e) => update('aadhaarLast4', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    error={errors.aadhaarLast4}
                    autoComplete="off"
                  />
                </div>
                <ImagePicker
                  id="maskedAadhaar"
                  label={t('apply.identity.maskedAadhaar')}
                  hint={t('apply.identity.maskedAadhaarHint')}
                  files={files.maskedAadhaar}
                  onChange={(value) => updateFiles('maskedAadhaar', value)}
                  error={errors.maskedAadhaar}
                />
                <ImagePicker
                  id="selfie"
                  label={t('apply.identity.selfie')}
                  hint={t('apply.identity.selfieHint')}
                  files={files.selfie}
                  onChange={(value) => updateFiles('selfie', value)}
                  error={errors.selfie}
                  capture="user"
                />
              </div>
            </div>
          )}

          {/* Step 3: clinic */}
          {step === 2 && (
            <div>
              <SectionTitle title={t('apply.clinic.title')} desc={t('apply.clinic.desc')} />
              <div className="space-y-6">
                <FormField
                  id="clinicName"
                  label={t('apply.clinic.name')}
                  value={form.clinicName}
                  onChange={(e) => update('clinicName', e.target.value)}
                  error={errors.clinicName}
                />
                <TextAreaField
                  id="clinicAddress"
                  label={t('apply.clinic.address')}
                  placeholder={t('apply.clinic.addressPlaceholder')}
                  value={form.clinicAddress}
                  onChange={(e) => update('clinicAddress', e.target.value)}
                  error={errors.clinicAddress}
                />

                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700">{t('apply.clinic.pin')}</p>
                  <p className="text-sm text-slate-500">{t('apply.clinic.pinHint')}</p>
                  <MapPicker
                    value={pin}
                    onChange={(value) => {
                      setPin(value);
                      clearError('latitude', 'longitude');
                    }}
                    error={errors.latitude || errors.longitude}
                  />
                </div>

                {/* Timings */}
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium text-slate-700">{t('apply.clinic.timings')}</legend>
                  {form.timings.map((row, index) => (
                    <div key={index} className="flex flex-wrap items-end gap-2">
                      <label className="flex flex-col gap-1 text-xs text-slate-500">
                        {t('apply.clinic.day')}
                        <select
                          value={row.day}
                          onChange={(e) => updateTiming(index, 'day', e.target.value)}
                          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                        >
                          {WEEK_DAYS.map((day) => (
                            <option key={day} value={day}>
                              {t(`days.${day}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-slate-500">
                        {t('apply.clinic.open')}
                        <input
                          type="time"
                          value={row.open}
                          onChange={(e) => updateTiming(index, 'open', e.target.value)}
                          className="h-11 rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-slate-500">
                        {t('apply.clinic.close')}
                        <input
                          type="time"
                          value={row.close}
                          onChange={(e) => updateTiming(index, 'close', e.target.value)}
                          className="h-11 rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                        />
                      </label>
                      {form.timings.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTiming(index)}
                          aria-label={t('apply.clinic.removeTiming')}
                          className="grid h-11 w-11 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Icon name="trash" className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {form.timings.length < 14 && (
                    <button type="button" onClick={addTiming} className={`${btn.ghost} ${btn.sm} text-emerald-700`}>
                      <Icon name="plus" className="h-4 w-4" />
                      {t('apply.clinic.addTiming')}
                    </button>
                  )}
                  {errors.timings && <p className="text-sm font-medium text-red-600">{errors.timings}</p>}
                </fieldset>

                <ImagePicker
                  id="clinicPhotos"
                  label={t('apply.clinic.photos')}
                  hint={t('apply.clinic.photosHint')}
                  files={files.clinicPhotos}
                  onChange={updateClinicPhotos}
                  error={errors.clinicPhotos}
                  max={MAX_CLINIC_PHOTOS}
                  capture="environment"
                />
                {files.clinicPhotos.length > 0 && (
                  <p className={`-mt-3 text-xs ${photoGps ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {photoGps ? t('apply.clinic.gpsSaved') : t('apply.clinic.gpsMissing')}
                  </p>
                )}

                <ImagePicker
                  id="addressProof"
                  label={t('apply.clinic.addressProof')}
                  hint={t('apply.clinic.addressProofHint')}
                  files={files.addressProof}
                  onChange={(value) => updateFiles('addressProof', value)}
                  error={errors.addressProof}
                />
              </div>
            </div>
          )}

          {/* Step 4: review + consent */}
          {step === 3 && (
            <div>
              <SectionTitle title={t('apply.review.title')} desc={t('apply.review.desc')} />
              <div className="space-y-4">
                <ReviewBlock
                  title={stepNames[0]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(0)}
                  rows={[
                    [t('apply.professional.registrationNumber'), form.registrationNumber.toUpperCase()],
                    [t('apply.professional.stateCouncil'), form.stateCouncil],
                    [t('apply.professional.qualification'), form.qualification],
                    [t('apply.professional.specialty'), t(`specialties.${form.specialty}`)],
                    [t('apply.professional.fee'), `₹${form.fee}`],
                    [t('apply.professional.languages'), form.languages.join(', ')],
                  ]}
                />
                <ReviewBlock
                  title={stepNames[1]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(1)}
                  rows={[
                    [t('apply.identity.aadhaarLast4'), `XXXX XXXX ${form.aadhaarLast4}`],
                    [t('apply.review.documents'), t('apply.review.filesCount', { count: 2 })],
                  ]}
                />
                <ReviewBlock
                  title={stepNames[2]}
                  editLabel={t('apply.review.edit')}
                  onEdit={() => goTo(2)}
                  rows={[
                    [t('apply.clinic.name'), form.clinicName],
                    [t('apply.clinic.address'), form.clinicAddress],
                    [
                      t('apply.clinic.timings'),
                      form.timings.map((row) => `${t(`days.${row.day}`)} ${row.open}–${row.close}`).join(', '),
                    ],
                    [
                      t('apply.review.documents'),
                      t('apply.review.filesCount', { count: files.clinicPhotos.length + files.addressProof.length }),
                    ],
                  ]}
                />

                <label
                  className={`flex cursor-pointer gap-3 rounded-xl border p-4 text-sm ${
                    errors.consent ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      clearError('consent');
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
                  />
                  <span className="text-slate-700">{t('apply.review.consent')}</span>
                </label>
                {errors.consent && <p className="text-sm font-medium text-red-600">{errors.consent}</p>}
              </div>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <Alert>{serverError}</Alert>

            {submitting && (
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1.5 text-sm text-slate-500">
                  {progress < 100 ? t('apply.uploading', { progress }) : t('apply.saving')}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-6">
              {step > 0 ? (
                <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className={`${btn.secondary} ${btn.md}`}>
                  <Icon name="chevronLeft" className="h-4 w-4" />
                  {t('common.back')}
                </button>
              ) : (
                <span />
              )}
              {step < 3 ? (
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
