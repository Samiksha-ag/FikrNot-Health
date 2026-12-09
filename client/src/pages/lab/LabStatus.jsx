import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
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
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { formatLongDate } from '../../utils/date';

export default function LabStatus() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const justApplied = location.state?.justApplied;

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/labs/application/me')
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

  if (!application) return <NotAppliedCard applyTo="/lab/apply" desc={t('labStatus.notAppliedDesc')} />;

  const status = application.verificationStatus;
  const received = application.documentsReceived;
  const formatDate = (value) => formatLongDate(value, language);
  const checks = t('labStatus.checks');

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <BackToDashboard />
        {justApplied && <JustSubmitted text={t('labStatus.submitted')} />}

        <StatusHero
          status={status}
          title={t(`labStatus.${status}.title`)}
          desc={t(`labStatus.${status}.desc`)}
          reason={status === 'rejected' ? application.rejectionReason : application.suspensionReason}
          retryTo="/lab/apply"
          retryLabel={t('doctorStatus.rejected.button')}
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <ChecksCard
              title={t('doctorStatus.whatWeCheck')}
              checks={application.nablAccredited ? [...checks, t('labStatus.nablCheck')] : checks}
              verified={status === 'verified'}
            />
            <DocumentsCard
              documents={[
                [t('labApply.registration.certificate'), received.registrationCertificate],
                [t('labApply.registration.addressProof'), received.addressProof],
                [t('labStatus.labPhotos', { count: received.labPhotos }), received.labPhotos > 0],
              ]}
            />
          </div>

          <SummaryCard
            status={status}
            rows={[
              [t('labApply.details.name'), application.name],
              [t('labApply.registration.number'), application.registrationNumber],
              [t('labApply.registration.registeredWith'), application.registeredWith],
              [t('labApply.registration.nabl'), application.nablAccredited ? t('common.yes') : t('common.no')],
              [t('doctorStatus.submittedOn'), formatDate(application.submittedAt)],
              ...(application.verifiedAt
                ? [
                    [t('doctorStatus.verifiedOn'), formatDate(application.verifiedAt)],
                    [t('doctorStatus.reVerifyBy'), formatDate(application.reVerifyBy)],
                  ]
                : []),
            ]}
          >
            {/* Prices can be added while the lab is being reviewed */}
            {status !== 'rejected' && (
              <Link to="/lab/prices" className={`${btn.primary} ${btn.sm} mt-5 w-full`}>
                <Icon name="tag" className="h-4 w-4" />
                {t('labStatus.managePrices')}
              </Link>
            )}
          </SummaryCard>
        </div>
      </div>
    </div>
  );
}
