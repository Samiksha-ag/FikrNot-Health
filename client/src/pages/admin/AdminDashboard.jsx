import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import { daysAgo } from '../../utils/admin';

// Admin screens are English-only: they are used by the FikrNot team, not by patients.

const TABS = [
  { status: 'pending', label: 'Pending', icon: 'clock', tone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  { status: 'verified', label: 'Verified', icon: 'shieldCheck', tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
  { status: 'rejected', label: 'Rejected', icon: 'xCircle', tone: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40' },
  { status: 'suspended', label: 'Suspended', icon: 'alert', tone: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800' },
];

// Doctors, labs and medical stores share the same verification flow; only the list rows differ
const KINDS = {
  doctors: { label: 'Doctors', icon: 'stethoscope', listKey: 'doctors', intro: 'A doctor is shown to patients only after you approve them here.' },
  labs: { label: 'Labs', icon: 'flask', listKey: 'labs', intro: "A lab's tests and prices are shown to patients only after you approve it here." },
  pharmacies: {
    label: 'Medical stores',
    icon: 'pill',
    listKey: 'pharmacies',
    intro: 'A medical store gets medicine requests from patients only after you approve it here.',
  },
};
const SINGULAR = { doctors: 'doctor', labs: 'lab', pharmacies: 'medical store' };

function DoctorRow({ doctor }) {
  return (
    <Link to={`/admin/doctors/${doctor.id}`} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">Dr. {doctor.user?.name || 'Unknown'}</p>
          <StatusBadge status={doctor.verificationStatus} />
        </div>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          {doctor.specialty} · {doctor.qualification} · Reg. {doctor.registrationNumber} ({doctor.stateCouncil})
        </p>
        {doctor.clinic && (
          <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
            {doctor.clinic.name}, {doctor.clinic.address}
          </p>
        )}
      </div>
      <RowEnd submittedAt={doctor.submittedAt} />
    </Link>
  );
}

function LabRow({ lab }) {
  return (
    <Link to={`/admin/labs/${lab.id}`} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{lab.name}</p>
          <StatusBadge status={lab.verificationStatus} />
          {lab.nablAccredited && (
            <span className="rounded-full bg-sky-100 dark:bg-sky-900/40 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:text-sky-300">NABL claimed</span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Reg. {lab.registrationNumber} ({lab.registeredWith}) · Contact: {lab.user?.name || 'Unknown'}
        </p>
        <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{lab.address}</p>
      </div>
      <RowEnd submittedAt={lab.submittedAt} />
    </Link>
  );
}

function PharmacyRow({ store }) {
  return (
    <Link to={`/admin/pharmacies/${store.id}`} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{store.name}</p>
          <StatusBadge status={store.verificationStatus} />
        </div>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Licence {store.drugLicenceNumber} · Pharmacist {store.pharmacistName} ({store.pharmacyCouncil})
        </p>
        <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{store.address}</p>
      </div>
      <RowEnd submittedAt={store.submittedAt} />
    </Link>
  );
}

function RowEnd({ submittedAt }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
      <span>Submitted {daysAgo(submittedAt)}</span>
      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
        Review <Icon name="arrowRight" className="h-4 w-4" />
      </span>
    </div>
  );
}

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const kind = KINDS[searchParams.get('type')] ? searchParams.get('type') : 'doctors';
  const status = TABS.some((tab) => tab.status === searchParams.get('status')) ? searchParams.get('status') : 'pending';

  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ key: null, items: [] }); // key = which kind+status these rows belong to
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setStats(data))
      .catch(() => {}); // the list below shows any real error
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/admin/${kind}`, { params: { status } })
      .then(({ data }) => active && setList({ key: `${kind}:${status}`, items: data[KINDS[kind].listKey] }))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [kind, status]);

  const select = (next) => setSearchParams({ ...(kind !== 'doctors' ? { type: kind } : {}), status, ...next });
  const kindStats = stats?.[kind];
  const items = list.key === `${kind}:${status}` ? list.items : [];

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Admin</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">Verification</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{KINDS[kind].intro}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/complaints" className={`${btn.secondary} ${btn.sm}`}>
              <Icon name="flag" className="h-4 w-4" />
              Complaints
              {stats?.complaints?.open > 0 && (
                <span
                  className={`rounded-full px-1.5 text-xs font-semibold ${
                    stats.complaints.urgentOpen > 0 ? 'bg-red-600 text-white' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {stats.complaints.open}
                </span>
              )}
            </Link>
            <Link to="/admin/feedback" className={`${btn.secondary} ${btn.sm}`}>
              <Icon name="message" className="h-4 w-4" />
              Feedback
              {stats?.feedback?.new > 0 && (
                <span className="rounded-full bg-sky-100 dark:bg-sky-900/40 px-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300">{stats.feedback.new}</span>
              )}
            </Link>
            <Link to="/admin/audit" className={`${btn.secondary} ${btn.sm}`}>
              <Icon name="list" className="h-4 w-4" />
              Audit log
            </Link>
          </div>
        </div>

        {/* Doctors / Labs switch, with the pending count on each */}
        <div role="tablist" className="mt-6 inline-flex max-w-full flex-wrap rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-sm">
          {Object.entries(KINDS).map(([key, value]) => {
            const active = key === kind;
            const pending = stats?.[key]?.pending;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSearchParams(key !== 'doctors' ? { type: key, status: 'pending' } : { status: 'pending' })}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
                  active ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Icon name={value.icon} className="h-4 w-4" />
                {value.label}
                {pending > 0 && (
                  <span className={`rounded-full px-1.5 text-xs ${active ? 'bg-white/25' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'}`}>{pending}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Stat cards double as tabs */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TABS.map((tab) => {
            const active = tab.status === status;
            return (
              <button
                key={tab.status}
                type="button"
                onClick={() => select({ status: tab.status })}
                aria-pressed={active}
                className={`${card} flex items-center gap-3 p-4 text-left transition ${
                  active ? 'ring-2 ring-emerald-500' : 'hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tab.tone}`}>
                  <Icon name={tab.icon} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-2xl font-bold text-slate-900 dark:text-slate-100">{kindStats ? kindStats[tab.status] : '–'}</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <section className={`${card} mt-6 overflow-hidden`}>
          <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              {TABS.find((tab) => tab.status === status).label} {SINGULAR[kind]} applications
              {status === 'pending' && <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">(oldest first)</span>}
            </h2>
          </div>

          {error && !loading ? (
            <div className="p-5">
              <Alert>{error}</Alert>
            </div>
          ) : loading || list.key !== `${kind}:${status}` ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 dark:text-slate-400">
              <Icon name="checkCircle" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2">Nothing here right now.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <li key={item.id}>
                  {kind === 'labs' ? <LabRow lab={item} /> : kind === 'pharmacies' ? <PharmacyRow store={item} /> : <DoctorRow doctor={item} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
