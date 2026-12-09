import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { card } from '../../components/ui/styles';
import { COMPLAINT_LABELS, COMPLAINT_STATUS_STYLE, daysAgo } from '../../utils/admin';

// English-only admin screen: private patient complaints about doctors and labs.

const TABS = [
  { status: 'open', label: 'Open', icon: 'flag', tone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  { status: 'resolved', label: 'Resolved', icon: 'checkCircle', tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
  { status: 'dismissed', label: 'Dismissed', icon: 'xCircle', tone: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800' },
];

function ComplaintRow({ complaint: c }) {
  return (
    <Link to={`/admin/complaints/${c.id}`} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {c.urgent && c.status === 'open' && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Urgent</span>
          )}
          <p className="font-semibold text-slate-900 dark:text-slate-100">{COMPLAINT_LABELS[c.category] || c.category}</p>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${COMPLAINT_STATUS_STYLE[c.status]}`}>{c.status}</span>
        </div>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          About <strong>{c.targetName || 'Unknown'}</strong> ({c.targetType === 'Lab' ? 'lab' : 'doctor'}) · from {c.patientName}
        </p>
        <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{c.description}</p>
      </div>
      <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
        <span>{c.status === 'open' ? `Reported ${daysAgo(c.createdAt)}` : `Closed ${daysAgo(c.closedAt)}`}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
          Open <Icon name="arrowRight" className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

export default function AdminComplaints() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = TABS.some((tab) => tab.status === searchParams.get('status')) ? searchParams.get('status') : 'open';

  const [counts, setCounts] = useState(null);
  const [list, setList] = useState({ status: null, items: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setCounts(data.complaints))
      .catch(() => {}); // the list below shows any real error
  }, []);

  useEffect(() => {
    let active = true;
    setError('');
    api
      .get('/admin/complaints', { params: { status } })
      .then(({ data }) => active && setList({ status, items: data.complaints }))
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [status]);

  const loading = list.status !== status;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Verification
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">Complaints</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Private reports from patients. Doctors and labs never see them. Urgent ones (fake provider, unsafe care, harassment) are at the top.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {TABS.map((tab) => {
            const active = tab.status === status;
            return (
              <button
                key={tab.status}
                type="button"
                onClick={() => setSearchParams({ status: tab.status })}
                aria-pressed={active}
                className={`${card} flex items-center gap-3 p-4 text-left transition ${active ? 'ring-2 ring-emerald-500' : 'hover:border-slate-300 dark:hover:border-slate-600'}`}
              >
                <span className={`hidden h-11 w-11 shrink-0 place-items-center rounded-xl sm:grid ${tab.tone}`}>
                  <Icon name={tab.icon} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-2xl font-bold text-slate-900 dark:text-slate-100">{counts ? counts[tab.status] : '–'}</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {tab.label}
                    {tab.status === 'open' && counts?.urgentOpen > 0 && <span className="ml-1 font-semibold text-red-600 dark:text-red-400">({counts.urgentOpen} urgent)</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <section className={`${card} mt-6 overflow-hidden`}>
          {error ? (
            <div className="p-5">
              <Alert>{error}</Alert>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> Loading…
            </div>
          ) : list.items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 dark:text-slate-400">
              <Icon name="checkCircle" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2">Nothing here right now.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {list.items.map((item) => (
                <li key={item.id}>
                  <ComplaintRow complaint={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
