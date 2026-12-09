import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import { FEEDBACK_TYPE_LABELS, daysAgo } from '../../utils/admin';

// English-only admin screen: optional app feedback from patients, providers and guests.
// Admins can mark it read, and pick a few (that the person allowed) for the home page.

const FACES = ['😞', '🙁', '😐', '🙂', '😄'];
const ROLE_LABELS = { patient: 'Patient', doctor: 'Doctor', lab: 'Lab', admin: 'Admin', guest: 'Guest' };

const TABS = [
  { status: 'new', label: 'New' },
  { status: 'all', label: 'All' },
];

function FeedbackCard({ item, onUpdate, busy, homeFull }) {
  const who = item.userName ? `${item.userName} (${ROLE_LABELS[item.role] || item.role})` : ROLE_LABELS[item.role] || item.role;

  return (
    <li className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start">
      <span className="text-4xl leading-none" role="img" aria-label={`${item.rating} out of 5`}>
        {FACES[item.rating - 1]}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{item.rating}/5</p>
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {FEEDBACK_TYPE_LABELS[item.type] || item.type}
          </span>
          {item.status === 'new' && (
            <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">New</span>
          )}
          {item.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 dark:bg-sky-900/40 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:text-sky-300">
              <Icon name="star" className="h-3 w-3" /> On home page
            </span>
          )}
        </div>

        {item.message ? (
          <p className="mt-2 whitespace-pre-line break-words text-slate-700 dark:text-slate-300">{item.message}</p>
        ) : (
          <p className="mt-2 text-sm italic text-slate-400">Rating only, no message.</p>
        )}

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          From {who} · {daysAgo(item.createdAt)} · {item.language === 'hi' ? 'Hindi' : 'English'}
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {item.allowPublic ? (
            <>
              <Icon name="checkCircle" className="mr-1 inline h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Allowed on the home page{item.displayName ? ` as "${item.displayName}"` : ' (no name given)'}
            </>
          ) : (
            <>
              <Icon name="eyeOff" className="mr-1 inline h-4 w-4" />
              Private: the person did not allow it on the home page
            </>
          )}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
        {item.status === 'new' && (
          <button type="button" disabled={busy} onClick={() => onUpdate(item.id, { status: 'read' })} className={`${btn.secondary} ${btn.sm}`}>
            <Icon name="check" className="h-4 w-4" />
            Mark read
          </button>
        )}
        {item.featured ? (
          <button type="button" disabled={busy} onClick={() => onUpdate(item.id, { featured: false })} className={`${btn.secondary} ${btn.sm}`}>
            <Icon name="x" className="h-4 w-4" />
            Remove from home
          </button>
        ) : (
          item.canFeature && (
            <button
              type="button"
              disabled={busy || homeFull}
              title={homeFull ? 'The home page is full. Remove one first.' : undefined}
              onClick={() => onUpdate(item.id, { featured: true })}
              className={`${btn.primary} ${btn.sm}`}
            >
              <Icon name="star" className="h-4 w-4" />
              Show on home
            </button>
          )
        )}
      </div>
    </li>
  );
}

export default function AdminFeedback() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') === 'all' ? 'all' : 'new';

  const [data, setData] = useState({ status: null, items: [], featuredCount: 0, maxFeatured: 6 });
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    setError('');
    api
      .get('/admin/feedback', { params: { status } })
      .then(({ data: res }) => active && setData({ status, items: res.feedback, featuredCount: res.featuredCount, maxFeatured: res.maxFeatured }))
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [status]);

  // Mark read / show on home / remove from home. Every home-page change goes to the audit log.
  const update = async (id, changes) => {
    setBusyId(id);
    setError('');
    try {
      const { data: res } = await api.patch(`/admin/feedback/${id}`, changes);
      setData((d) => {
        const before = d.items.find((item) => item.id === id);
        const featuredDelta = before && before.featured !== res.featured ? (res.featured ? 1 : -1) : 0;
        return {
          ...d,
          featuredCount: d.featuredCount + featuredDelta,
          items: d.items.map((item) => (item.id === id ? { ...item, status: res.status, featured: res.featured } : item)),
        };
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const loading = data.status !== status;
  const homeFull = data.featuredCount >= data.maxFeatured;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Verification
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">App feedback</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Optional feedback about FikrNot itself. Only feedback the person allowed, with a written message, can be shown on the home page.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {TABS.map((tab) => (
              <button
                key={tab.status}
                type="button"
                aria-pressed={tab.status === status}
                onClick={() => setSearchParams({ status: tab.status })}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab.status === status ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <Icon name="star" className="mr-1 inline h-4 w-4 text-sky-600 dark:text-sky-400" />
            On the home page: <strong className="text-slate-900 dark:text-slate-100">{data.featuredCount}</strong> of {data.maxFeatured}
          </p>
        </div>

        {error && (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        )}

        <section className={`${card} mt-6 overflow-hidden`}>
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> Loading…
            </div>
          ) : data.items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 dark:text-slate-400">
              <Icon name="message" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2">{status === 'new' ? 'No new feedback.' : 'No feedback yet.'}</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.items.map((item) => (
                <FeedbackCard key={item.id} item={item} onUpdate={update} busy={busyId === item.id} homeFull={homeFull} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
