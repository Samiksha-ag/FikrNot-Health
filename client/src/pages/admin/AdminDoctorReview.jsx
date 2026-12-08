import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import MapPicker from '../../components/MapPicker';
import StatusBadge from '../../components/StatusBadge';
import TextAreaField from '../../components/TextAreaField';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';

// English-only admin screen: everything needed to approve or reject one doctor.

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

const formatDistance = (metres) => (metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`);

const ACTION_STYLE = {
  approve: 'bg-emerald-100 text-emerald-800',
  reinstate: 'bg-emerald-100 text-emerald-800',
  reject: 'bg-red-100 text-red-700',
  suspend: 'bg-slate-200 text-slate-700',
};

function Section({ title, icon, children, aside }) {
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <Icon name={icon} className="h-5 w-5 text-emerald-600" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function DocImage({ src, label }) {
  if (!src) {
    return (
      <div className="grid aspect-4/3 place-items-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-400">
        {label}: missing
      </div>
    );
  }
  return (
    <figure className="space-y-1.5">
      <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <img src={src} alt={label} className="aspect-4/3 w-full object-contain transition hover:scale-[1.02]" />
      </a>
      <figcaption className="text-sm font-medium text-slate-700">{label}</figcaption>
    </figure>
  );
}

function Rows({ rows }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5">
          <dt className="text-slate-500">{label}</dt>
          <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AdminDoctorReview() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [checked, setChecked] = useState({});
  const [reasonFor, setReasonFor] = useState(null); // 'reject' | 'suspend' | null
  const [reason, setReason] = useState('');
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await api.get(`/admin/doctors/${id}`);
      setData(response.data);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data && !loadError) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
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
  const allChecked = checklist.every((_, index) => checked[index]);

  const act = async (action) => {
    if (action === 'approve' && !window.confirm(`Approve Dr. ${name}? They will become visible to patients.`)) return;
    if (action === 'reinstate' && !window.confirm(`Reinstate Dr. ${name}?`)) return;

    setActing(true);
    setActionError('');
    try {
      const response = await api.patch(`/admin/doctors/${id}/status`, {
        action,
        reason: reason.trim() || undefined,
      });
      setNotice(response.data.message);
      setReasonFor(null);
      setReason('');
      setChecked({});
      await load();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setActing(false);
    }
  };

  const copyRegistration = () => navigator.clipboard?.writeText(doctor.registrationNumber);

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <Icon name="chevronLeft" className="h-4 w-4" />
          All applications
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Dr. {name}</h1>
          <StatusBadge status={status} size="lg" />
        </div>
        <p className="mt-1 text-slate-600">
          {doctor.specialty} · Submitted {formatDate(doctor.submittedAt)}
        </p>

        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <Icon name="checkCircle" className="h-4 w-4" />
            {notice}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left: evidence */}
          <div className="space-y-6 lg:col-span-2">
            <Section
              title="Identity"
              icon="idCard"
              aside={
                <button type="button" onClick={load} disabled={refreshing} className={`${btn.ghost} h-9 px-3 text-sm`}>
                  {refreshing ? <Spinner className="h-4 w-4" /> : <Icon name="refresh" className="h-4 w-4" />}
                  Refresh links
                </button>
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <DocImage src={doctor.documents.maskedAadhaar} label={`Masked Aadhaar (last 4: ${doctor.aadhaarLast4})`} />
                <DocImage src={doctor.documents.selfie} label="Live selfie" />
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Private files. These links expire in {doctor.documents.linksExpireInMinutes} minutes. Use “Refresh links” if an
                image stops loading. Never download or share them.
              </p>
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
              <p className="mt-3 text-xs text-slate-500">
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

                <h3 className="mt-5 text-sm font-semibold text-slate-900">Clinic photos</h3>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {clinic.photos.map((photo, index) => (
                    <figure key={photo.url || index} className="space-y-1.5">
                      <a href={photo.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        <img src={photo.url} alt={`Clinic photo ${index + 1}`} className="aspect-square w-full object-cover" />
                      </a>
                      <figcaption
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          photo.nearPin === null
                            ? 'bg-slate-100 text-slate-600'
                            : photo.nearPin
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {photo.nearPin === null
                          ? 'No phone location'
                          : `${formatDistance(photo.distanceFromPinMetres)} from pin`}
                      </figcaption>
                    </figure>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Distance = where the doctor's phone was when adding photos vs. the map pin. Far away is a warning sign.
                </p>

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
            <Section title="Account" icon="user">
              <Rows
                rows={[
                  ['Name', name],
                  ['Mobile', `${doctor.user?.phone || '—'} ${doctor.user?.phoneVerified ? '✓' : '(not verified)'}`],
                  ['Email', `${doctor.user?.email || '—'} ${doctor.user?.emailVerified ? '✓' : '(not verified)'}`],
                  ['Joined', formatDate(doctor.user?.createdAt)],
                ]}
              />
            </Section>

            <Section title="Decision" icon="shieldCheck">
              {status === 'pending' && (
                <ul className="mb-5 space-y-2.5">
                  {checklist.map((item, index) => (
                    <li key={item}>
                      <label className="flex cursor-pointer gap-3 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(checked[index])}
                          onChange={(e) => setChecked((prev) => ({ ...prev, [index]: e.target.checked }))}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                        />
                        {item}
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              {reasonFor ? (
                <div className="space-y-3">
                  <TextAreaField
                    id="reason"
                    label={reasonFor === 'reject' ? 'Why are you rejecting? (the doctor sees this)' : 'Why are you suspending?'}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={500}
                    placeholder={
                      reasonFor === 'reject'
                        ? 'e.g. Name on Aadhaar does not match the NMC register'
                        : 'e.g. Serious complaint under investigation'
                    }
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => act(reasonFor)}
                      disabled={acting || !reason.trim()}
                      className={`${btn.danger} ${btn.sm} flex-1`}
                    >
                      {acting && <Spinner className="h-4 w-4" />}
                      Confirm {reasonFor}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReasonFor(null);
                        setReason('');
                      }}
                      className={`${btn.secondary} ${btn.sm}`}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => act('approve')}
                        disabled={acting || !allChecked}
                        className={`${btn.primary} ${btn.md} w-full`}
                      >
                        {acting ? <Spinner className="h-4 w-4" /> : <Icon name="shieldCheck" className="h-4 w-4" />}
                        Approve
                      </button>
                      {!allChecked && <p className="text-xs text-slate-500">Tick every check above to enable Approve.</p>}
                      <button type="button" onClick={() => setReasonFor('reject')} className={`${btn.secondary} ${btn.md} w-full text-red-700`}>
                        Reject
                      </button>
                    </>
                  )}
                  {status === 'verified' && (
                    <button type="button" onClick={() => setReasonFor('suspend')} className={`${btn.secondary} ${btn.md} w-full text-red-700`}>
                      Suspend
                    </button>
                  )}
                  {status === 'suspended' && (
                    <button type="button" onClick={() => act('reinstate')} disabled={acting} className={`${btn.primary} ${btn.md} w-full`}>
                      Reinstate
                    </button>
                  )}
                  {status === 'rejected' && (
                    <p className="text-sm text-slate-600">Rejected. The doctor can fix the problems and apply again.</p>
                  )}
                  {(doctor.rejectionReason || doctor.suspensionReason) && (
                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                      <span className="font-semibold">Reason:</span> {doctor.rejectionReason || doctor.suspensionReason}
                    </p>
                  )}
                  {doctor.reVerifyBy && status === 'verified' && (
                    <p className="text-xs text-slate-500">Re-verification due by {formatDate(doctor.reVerifyBy)}</p>
                  )}
                </div>
              )}
              {actionError && (
                <div className="mt-3">
                  <Alert>{actionError}</Alert>
                </div>
              )}
            </Section>

            <Section title="History" icon="list">
              {history.length === 0 ? (
                <p className="text-sm text-slate-500">No admin actions yet.</p>
              ) : (
                <ol className="space-y-3">
                  {history.map((entry, index) => (
                    <li key={index} className="text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ACTION_STYLE[entry.action] || 'bg-slate-100'}`}>
                          {entry.action}
                        </span>
                        <span className="text-slate-500">
                          by {entry.admin} · {formatDate(entry.timestamp)}
                        </span>
                      </div>
                      {entry.reason && <p className="mt-1 text-slate-700">{entry.reason}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
