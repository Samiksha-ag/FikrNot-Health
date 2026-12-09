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

// English-only admin screen: everything needed to approve or reject one doctor.

export default function AdminDoctorReview() {
  const { id } = useParams();
  const { data, loadError, refreshing, load, act, notice } = useAdminReview(`/admin/doctors/${id}`);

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

  const { doctor, clinic, history, nmcRegisterUrl } = data;
  const status = doctor.verificationStatus;
  const name = doctor.user?.name || 'Unknown';

  // The admin ticks each of these after checking it with their own eyes
  const checklist = [
    `Aadhaar is masked: only the last 4 digits are visible and they are ${doctor.aadhaarLast4}`,
    `Name on the Aadhaar matches the account name "${name}"`,
    'The selfie shows the same person as the Aadhaar photo',
    `Registration ${doctor.registrationNumber} is on the NMC register with the same name and council`,
    'Clinic photos show a real clinic and match the address',
    'The address proof matches the clinic address',
  ];

  const copyRegistration = () => navigator.clipboard?.writeText(doctor.registrationNumber);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          All applications
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">Dr. {name}</h1>
          <StatusBadge status={status} size="lg" />
        </div>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          {doctor.specialty} · Submitted {formatDateTime(doctor.submittedAt)}
        </p>

        <SuccessNotice text={notice} />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left: evidence */}
          <div className="space-y-6 lg:col-span-2">
            <Section title="Identity" icon="idCard" aside={<RefreshLinksButton onClick={load} refreshing={refreshing} />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <DocImage src={doctor.documents.maskedAadhaar} label={`Masked Aadhaar (last 4: ${doctor.aadhaarLast4})`} />
                <DocImage src={doctor.documents.selfie} label="Live selfie" />
              </div>
              <PrivateLinksNote minutes={doctor.documents.linksExpireInMinutes} />
            </Section>

            <Section title="Medical registration" icon="stethoscope">
              <Rows
                rows={[
                  ['Registration number', doctor.registrationNumber],
                  ['State medical council', doctor.stateCouncil],
                  ['Qualification', doctor.qualification],
                ]}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={nmcRegisterUrl} target="_blank" rel="noreferrer" className={`${btn.primary} ${btn.sm}`}>
                  <Icon name="externalLink" className="h-4 w-4" />
                  Open NMC register
                </a>
                <button type="button" onClick={copyRegistration} className={`${btn.secondary} ${btn.sm}`}>
                  Copy reg. number
                </button>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Search by registration number and council. The name on the register must match the Aadhaar name.
              </p>
            </Section>

            {clinic && (
              <Section title="Clinic" icon="clinic">
                <Rows
                  rows={[
                    ['Clinic name', clinic.name],
                    ['Address', clinic.address],
                  ]}
                />
                <div className="mt-4">
                  <MapPicker value={{ lat: clinic.latitude, lng: clinic.longitude }} readOnly heightClass="h-60" />
                </div>

                <h3 className="mt-5 text-sm font-semibold text-slate-900 dark:text-slate-100">Clinic photos</h3>
                <PhotoGrid photos={clinic.photos} altPrefix="Clinic photo" who="doctor" />

                <div className="mt-5 max-w-sm">
                  <DocImage src={doctor.documents.addressProof} label="Address proof" />
                </div>
              </Section>
            )}

            <Section title="Practice details" icon="calendar">
              <Rows
                rows={[
                  ['Specialty', doctor.specialty],
                  ['Consultation fee', `₹${doctor.fee}`],
                  ['Languages', doctor.languages?.join(', ')],
                  ['Gender', doctor.gender && doctor.gender[0].toUpperCase() + doctor.gender.slice(1)],
                  ['Timings', doctor.timings?.map((row) => `${row.day} ${row.open}–${row.close}`).join(', ')],
                ]}
              />
            </Section>
          </div>

          {/* Right: decision */}
          <div className="space-y-6">
            <AccountSection user={doctor.user} />
            <DecisionPanel
              status={status}
              checklist={checklist}
              onAct={act}
              who="doctor"
              confirmText={{
                approve: `Approve Dr. ${name}? They will become visible to patients.`,
                reinstate: `Reinstate Dr. ${name}?`,
              }}
              currentReason={doctor.rejectionReason || doctor.suspensionReason}
              reVerifyBy={doctor.reVerifyBy}
              rejectPlaceholder="e.g. Name on Aadhaar does not match the NMC register"
            />
            <HistorySection history={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
