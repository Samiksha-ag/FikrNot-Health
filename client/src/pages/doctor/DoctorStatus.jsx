import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';

const HEADER_STYLE = {
  pending: 'from-amber-500 to-orange-500',
  verified: 'from-emerald-600 to-teal-700',
  rejected: 'from-red-600 to-rose-600',
  suspended: 'from-slate-600 to-slate-800',
};
const HEADER_ICON = { pending: 'clock', verified: 'shieldCheck', rejected: 'xCircle', suspended: 'alert' };

export default function DoctorStatus() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const justApplied = location.state?.justApplied;

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/doctors/application/me')
      .then(({ data }) => active && setApplication(data.application))
      .catch((error) => active && setLoadError(error))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (value) =>
    value
      ? new Date(value).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '—';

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

  // Has not applied yet
  if (!application) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className={`${card} p-8 text-center`}>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Icon name="fileCheck" className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('doctorStatus.notApplied.title')}</h1>
          <p className="mt-2 text-slate-600">{t('doctorStatus.notApplied.desc')}</p>
          <Link to="/doctor/apply" className={`${btn.primary} ${btn.md} mt-6`}>
            {t('doctorStatus.notApplied.button')}
          </Link>
        </div>
      </div>
    );
  }

  const status = application.verificationStatus;
  const received = application.documentsReceived;
  const documents = [
    [t('apply.identity.maskedAadhaar'), received.maskedAadhaar],
    [t('apply.identity.selfie'), received.selfie],
    [t('apply.clinic.addressProof'), received.addressProof],
    [t('doctorStatus.clinicPhotos', { count: received.clinicPhotos }), received.clinicPhotos > 0],
  ];
  const checks = t('doctorStatus.checks');
  const reason = status === 'rejected' ? application.rejectionReason : application.suspensionReason;

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>

        {justApplied && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t('doctorStatus.submitted')}
          </div>
        )}

        {/* Big status header */}
        <section
          className={`relative mt-4 overflow-hidden rounded-3xl bg-linear-to-br p-6 text-white sm:p-8 ${HEADER_STYLE[status]}`}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/20">
              <Icon name={HEADER_ICON[status]} className="h-8 w-8" />
            </span>
            <div className="flex-1">
              <h1 className="text-2xl font-bold sm:text-3xl">{t(`doctorStatus.${status}.title`)}</h1>
              <p className="mt-1 text-white/90">{t(`doctorStatus.${status}.desc`)}</p>
            </div>
          </div>
          {reason && (
            <div className="relative mt-5 rounded-xl bg-white/15 p-4 text-sm">
              <span className="font-semibold">{t('apply.reason')}:</span> {reason}
            </div>
          )}
          {status === 'rejected' && (
            <Link to="/doctor/apply" className={`${btn.md} relative mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 font-semibold text-red-700 hover:bg-red-50`}>
              {t('doctorStatus.rejected.button')}
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          )}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* What the admin checks */}
            <section className={`${card} p-6`}>
              <h2 className="font-semibold text-slate-900">{t('doctorStatus.whatWeCheck')}</h2>
              <ul className="mt-4 space-y-3">
                {checks.map((check) => (
                  <li key={check} className="flex gap-3 text-sm text-slate-700">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                        status === 'verified' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Icon name={status === 'verified' ? 'check' : 'clock'} className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {check}
                  </li>
                ))}
              </ul>
            </section>

            {/* Documents */}
            <section className={`${card} p-6`}>
              <h2 className="font-semibold text-slate-900">{t('doctorStatus.documents')}</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {documents.map(([label, ok]) => (
                  <li key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-slate-700">{label}</span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${ok ? 'text-emerald-700' : 'text-red-600'}`}>
                      <Icon name={ok ? 'checkCircle' : 'xCircle'} className="h-4 w-4" />
                      {ok ? t('doctorStatus.received') : t('doctorStatus.missing')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">{t('doctorStatus.privateNote')}</p>
            </section>
          </div>

          {/* Summary */}
          <aside className={`${card} h-fit p-6`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-900">{t('doctorStatus.summary')}</h2>
              <StatusBadge status={status} />
            </div>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {[
                [t('apply.professional.registrationNumber'), application.registrationNumber],
                [t('apply.professional.specialty'), t(`specialties.${application.specialty}`)],
                [t('apply.professional.fee'), `₹${application.fee}`],
                [t('apply.clinic.name'), application.clinic?.name],
                [t('doctorStatus.submittedOn'), formatDate(application.submittedAt)],
                ...(application.verifiedAt
                  ? [
                      [t('doctorStatus.verifiedOn'), formatDate(application.verifiedAt)],
                      [t('doctorStatus.reVerifyBy'), formatDate(application.reVerifyBy)],
                    ]
                  : []),
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
