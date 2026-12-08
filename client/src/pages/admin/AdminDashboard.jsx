import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';

// Admin screens are English-only: they are used by the FikrNot team, not by patients.

const TABS = [
  { status: 'pending', label: 'Pending', icon: 'clock', tone: 'text-amber-600 bg-amber-50' },
  { status: 'verified', label: 'Verified', icon: 'shieldCheck', tone: 'text-emerald-600 bg-emerald-50' },
  { status: 'rejected', label: 'Rejected', icon: 'xCircle', tone: 'text-red-600 bg-red-50' },
  { status: 'suspended', label: 'Suspended', icon: 'alert', tone: 'text-slate-600 bg-slate-100' },
];

const daysAgo = (date) => {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  if (days <= 0) return 'today';
  return days === 1 ? '1 day ago' : `${days} days ago`;
};

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = TABS.some((tab) => tab.status === searchParams.get('status'))
    ? searchParams.get('status')
    : 'pending';

  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setStats(data.doctors))
      .catch(() => {}); // the list below shows any real error
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get('/admin/doctors', { params: { status } })
      .then(({ data }) => active && setDoctors(data.doctors))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [status]);

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-700">Admin</p>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Doctor verification</h1>
            <p className="mt-1 text-slate-600">
              A doctor is shown to patients only after you approve them here.
            </p>
          </div>
          <Link to="/admin/audit" className={`${btn.secondary} ${btn.sm}`}>
            <Icon name="list" className="h-4 w-4" />
            Audit log
          </Link>
        </div>

        {/* Stat cards double as tabs */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TABS.map((tab) => {
            const active = tab.status === status;
            return (
              <button
                key={tab.status}
                type="button"
                onClick={() => setSearchParams({ status: tab.status })}
                aria-pressed={active}
                className={`${card} flex items-center gap-3 p-4 text-left transition ${
                  active ? 'ring-2 ring-emerald-500' : 'hover:border-slate-300'
                }`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tab.tone}`}>
                  <Icon name={tab.icon} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-2xl font-bold text-slate-900">{stats ? stats[tab.status] : '–'}</span>
                  <span className="text-sm text-slate-500">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <section className={`${card} mt-6 overflow-hidden`}>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              {TABS.find((tab) => tab.status === status).label} applications
              {status === 'pending' && <span className="ml-2 text-sm font-normal text-slate-500">(oldest first)</span>}
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <Spinner /> Loading…
            </div>
          ) : error ? (
            <div className="p-5">
              <Alert>{error}</Alert>
            </div>
          ) : doctors.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <Icon name="checkCircle" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2">Nothing here right now.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {doctors.map((doctor) => (
                <li key={doctor.id}>
                  <Link
                    to={`/admin/doctors/${doctor.id}`}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">Dr. {doctor.user?.name || 'Unknown'}</p>
                        <StatusBadge status={doctor.verificationStatus} />
                      </div>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {doctor.specialty} · {doctor.qualification} · Reg. {doctor.registrationNumber} ({doctor.stateCouncil})
                      </p>
                      {doctor.clinic && (
                        <p className="mt-0.5 truncate text-sm text-slate-500">
                          {doctor.clinic.name}, {doctor.clinic.address}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-500">
                      <span>Submitted {daysAgo(doctor.submittedAt)}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        Review <Icon name="arrowRight" className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
