import { Link, useParams } from 'react-router';
import MapPicker from '../../components/MapPicker';
import StatusBadge from '../../components/StatusBadge';
import {
  Section,
  Rows,
  DocImage,
  RefreshLinksButton,
  PrivateLinksNote,
  PhotoGrid,
  DecisionPanel,
  AccountSection,
  HistorySection,
  SuccessNotice,
} from '../../components/admin/ReviewParts';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn } from '../../components/ui/styles';
import useAdminReview from '../../hooks/useAdminReview';
import { formatDateTime } from '../../utils/admin';
import { CLINICAL_ESTABLISHMENTS_URL, NABL_DIRECTORY_URL } from '../../constants/lab';

// English-only admin screen: everything needed to approve or reject one lab.

export default function AdminLabReview() {
  const { id } = useParams();
  const { data, loadError, refreshing, load, act, notice } = useAdminReview(`/admin/labs/${id}`);

  if (!data && !loadError) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> Loading…
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{loadError}</Alert>
      </div>
    );
  }

  const { lab, history } = data;
  const status = lab.verificationStatus;

  // The admin ticks each of these after checking it with their own eyes
  const checklist = [
    `The registration certificate is clear and shows the lab name "${lab.name}" and number ${lab.registrationNumber}`,
    `The registration is valid with ${lab.registeredWith} (checked on the official register or portal)`,
    ...(lab.nablAccredited
      ? [`NABL certificate ${lab.nablCertificateNumber || '(number not given)'} is listed for this lab on the NABL website`]
      : []),
    'Lab photos show a real working lab and match the address',
    'The address proof matches the lab address',
  ];

  const copyRegistration = () => navigator.clipboard?.writeText(lab.registrationNumber);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin?type=labs" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          All lab applications
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{lab.name}</h1>
          <StatusBadge status={status} size="lg" />
        </div>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Diagnostic lab · Submitted {formatDateTime(lab.submittedAt)}
        </p>

        <SuccessNotice text={notice} />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left: evidence */}
          <div className="space-y-6 lg:col-span-2">
            <Section title="Registration" icon="fileCheck" aside={<RefreshLinksButton onClick={load} refreshing={refreshing} />}>
              <Rows
                rows={[
                  ['Registration number', lab.registrationNumber],
                  ['Registered with', lab.registeredWith],
                  ['NABL accredited', lab.nablAccredited ? `Yes (${lab.nablCertificateNumber || 'number not given'})` : 'No'],
                ]}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={CLINICAL_ESTABLISHMENTS_URL} target="_blank" rel="noreferrer" className={`${btn.primary} ${btn.sm}`}>
                  <Icon name="externalLink" className="h-4 w-4" />
                  Clinical establishments register
                </a>
                {lab.nablAccredited && (
                  <a href={NABL_DIRECTORY_URL} target="_blank" rel="noreferrer" className={`${btn.secondary} ${btn.sm}`}>
                    <Icon name="externalLink" className="h-4 w-4" />
                    NABL website
                  </a>
                )}
                <button type="button" onClick={copyRegistration} className={`${btn.secondary} ${btn.sm}`}>
                  Copy reg. number
                </button>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <DocImage src={lab.documents.registrationCertificate} label="Registration certificate" />
                <DocImage src={lab.documents.addressProof} label="Address proof" />
              </div>
              <PrivateLinksNote minutes={lab.documents.linksExpireInMinutes} />
            </Section>

            <Section title="Lab location" icon="flask">
              <Rows rows={[['Address', lab.address]]} />
              <div className="mt-4">
                <MapPicker value={{ lat: lab.latitude, lng: lab.longitude }} readOnly heightClass="h-60" />
              </div>
              <h3 className="mt-5 text-sm font-semibold text-slate-900 dark:text-slate-100">Lab photos</h3>
              <PhotoGrid photos={lab.photos} altPrefix="Lab photo" who="lab" />
            </Section>

            <Section title="Opening hours" icon="calendar">
              <Rows rows={[['Timings', lab.timings?.map((row) => `${row.day} ${row.open}–${row.close}`).join(', ')]]} />
            </Section>
          </div>

          {/* Right: decision */}
          <div className="space-y-6">
            <AccountSection user={lab.user} />
            <DecisionPanel
              status={status}
              checklist={checklist}
              onAct={act}
              who="lab"
              confirmText={{
                approve: `Approve ${lab.name}? Its tests and prices will become visible to patients.`,
                reinstate: `Reinstate ${lab.name}?`,
              }}
              currentReason={lab.rejectionReason || lab.suspensionReason}
              reVerifyBy={lab.reVerifyBy}
              rejectPlaceholder="e.g. Registration certificate is not readable"
            />
            <HistorySection history={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
