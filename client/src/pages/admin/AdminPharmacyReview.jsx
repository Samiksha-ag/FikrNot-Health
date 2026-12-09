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
import { PHARMACY_COUNCIL_URL } from '../../constants/pharmacy';

// English-only admin screen: everything needed to approve or reject one medical store.

export default function AdminPharmacyReview() {
  const { id } = useParams();
  const { data, loadError, refreshing, load, act, notice } = useAdminReview(`/admin/pharmacies/${id}`);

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

  const { pharmacy: store, history } = data;
  const status = store.verificationStatus;

  // The admin ticks each of these after checking it with their own eyes
  const checklist = [
    `The drug licence is clear, valid today, and shows the store name "${store.name}" and number ${store.drugLicenceNumber} (retail licence, Form 20/21)`,
    `${store.pharmacistName} is registered with ${store.pharmacyCouncil} as number ${store.pharmacistRegistrationNumber} (checked on the council's register or by calling the council)`,
    'The pharmacist named on the certificate is the same person, and the licence lists this pharmacist or the store employs them',
    'Store photos show a real medical store with its name board, and match the address',
    'The address proof matches the store address',
  ];

  const copy = (text) => navigator.clipboard?.writeText(text);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin?type=pharmacies" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          All medical store applications
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{store.name}</h1>
          <StatusBadge status={status} size="lg" />
        </div>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Medical store · Submitted {formatDateTime(store.submittedAt)}
        </p>

        <SuccessNotice text={notice} />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left: evidence */}
          <div className="space-y-6 lg:col-span-2">
            <Section title="Drug licence and pharmacist" icon="fileCheck" aside={<RefreshLinksButton onClick={load} refreshing={refreshing} />}>
              <Rows
                rows={[
                  ['Drug licence number', store.drugLicenceNumber],
                  ['Registered pharmacist', store.pharmacistName],
                  ['Pharmacist registration', store.pharmacistRegistrationNumber],
                  ['State Pharmacy Council', store.pharmacyCouncil],
                ]}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={PHARMACY_COUNCIL_URL} target="_blank" rel="noreferrer" className={`${btn.primary} ${btn.sm}`}>
                  <Icon name="externalLink" className="h-4 w-4" />
                  Pharmacy Council of India
                </a>
                <button type="button" onClick={() => copy(store.drugLicenceNumber)} className={`${btn.secondary} ${btn.sm}`}>
                  Copy licence no.
                </button>
                <button type="button" onClick={() => copy(store.pharmacistRegistrationNumber)} className={`${btn.secondary} ${btn.sm}`}>
                  Copy pharmacist no.
                </button>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <DocImage src={store.documents.drugLicence} label="Drug licence" />
                <DocImage src={store.documents.pharmacistCertificate} label="Pharmacist certificate" />
                <DocImage src={store.documents.addressProof} label="Address proof" />
              </div>
              <PrivateLinksNote minutes={store.documents.linksExpireInMinutes} />
            </Section>

            <Section title="Store location" icon="pill">
              <Rows
                rows={[
                  ['Address', store.address],
                  ['Delivers up to', `${store.deliveryRadiusKm} km`],
                ]}
              />
              <div className="mt-4">
                <MapPicker value={{ lat: store.latitude, lng: store.longitude }} readOnly heightClass="h-60" />
              </div>
              <h3 className="mt-5 text-sm font-semibold text-slate-900 dark:text-slate-100">Store photos</h3>
              <PhotoGrid photos={store.photos} altPrefix="Store photo" who="store" />
            </Section>

            <Section title="Opening hours" icon="calendar">
              <Rows rows={[['Timings', store.timings?.map((row) => `${row.day} ${row.open}–${row.close}`).join(', ')]]} />
            </Section>
          </div>

          {/* Right: decision */}
          <div className="space-y-6">
            <AccountSection user={store.user} />
            <DecisionPanel
              status={status}
              checklist={checklist}
              onAct={act}
              who="store"
              confirmText={{
                approve: `Approve ${store.name}? It will start getting medicine requests from nearby patients.`,
                reinstate: `Reinstate ${store.name}?`,
              }}
              currentReason={store.rejectionReason || store.suspensionReason}
              reVerifyBy={store.reVerifyBy}
              rejectPlaceholder="e.g. Drug licence has expired"
            />
            <HistorySection history={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
