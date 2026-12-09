import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import {
  BackToDashboard,
  JustSubmitted,
  StatusHero,
  ChecksCard,
  DocumentsCard,
  SummaryCard,
  NotAppliedCard,
} from '../../components/apply/StatusParts';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import useLanguage from '../../hooks/useLanguage';
import { formatLongDate } from '../../utils/date';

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

  if (!application) return <NotAppliedCard applyTo="/doctor/apply" desc={t('doctorStatus.notApplied.desc')} />;

  const status = application.verificationStatus;
  const received = application.documentsReceived;
  const formatDate = (value) => formatLongDate(value, language);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <BackToDashboard />
        {justApplied && <JustSubmitted text={t('doctorStatus.submitted')} />}

        <StatusHero
          status={status}
          title={t(`doctorStatus.${status}.title`)}
          desc={t(`doctorStatus.${status}.desc`)}
          reason={status === 'rejected' ? application.rejectionReason : application.suspensionReason}
          retryTo="/doctor/apply"
          retryLabel={t('doctorStatus.rejected.button')}
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <ChecksCard title={t('doctorStatus.whatWeCheck')} checks={t('doctorStatus.checks')} verified={status === 'verified'} />
            <DocumentsCard
              documents={[
                [t('apply.identity.maskedAadhaar'), received.maskedAadhaar],
                [t('apply.identity.selfie'), received.selfie],
                [t('apply.clinic.addressProof'), received.addressProof],
                [t('doctorStatus.clinicPhotos', { count: received.clinicPhotos }), received.clinicPhotos > 0],
              ]}
            />
          </div>

          <SummaryCard
            status={status}
            rows={[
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
            ]}
          />
        </div>
      </div>
    </div>
  );
}
