import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import { Section, Rows, HistorySection, SuccessNotice } from '../../components/admin/ReviewParts';
import StatusBadge from '../../components/StatusBadge';
import TextAreaField from '../../components/TextAreaField';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn } from '../../components/ui/styles';
import { COMPLAINT_LABELS, COMPLAINT_STATUS_STYLE, formatDateTime } from '../../utils/admin';

// English-only admin screen: one complaint, with everything needed to act on it.

// Resolve (action taken) or dismiss (no action needed). The note is shown to the patient.
function ClosePanel({ onClose }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const act = async (action) => {
    if (note.trim().length < 5) {
      setError('Write a short note for the patient (at least 5 characters).');
      return;
    }
    if (!window.confirm(`${action === 'resolve' ? 'Resolve' : 'Dismiss'} this complaint? This cannot be undone.`)) return;
    setBusy(action);
    setError('');
    try {
      await onClose(action, note.trim());
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(null);
    }
  };

  return (
    <Section title="Decision" icon="checkCircle">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        If the doctor or lab may be fake or unsafe, <strong>suspend them first</strong> from their review page, then resolve this complaint.
      </p>
      <div className="mt-4">
        <TextAreaField
          id="note"
          rows={3}
          maxLength={1000}
          label="Note for the patient"
          hint="The patient sees this in 'My complaints'. Saved in the audit log."
          placeholder="E.g. We called the doctor and the extra fee was refunded."
          value={note}
          error={error}
          onChange={(e) => {
            setNote(e.target.value);
            setError('');
          }}
        />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => act('resolve')} disabled={Boolean(busy)} className={`${btn.primary} ${btn.md}`}>
          {busy === 'resolve' ? <Spinner className="h-4 w-4" /> : <Icon name="checkCircle" className="h-4 w-4" />}
          Resolve (action taken)
        </button>
        <button type="button" onClick={() => act('dismiss')} disabled={Boolean(busy)} className={`${btn.secondary} ${btn.md}`}>
          {busy === 'dismiss' ? <Spinner className="h-4 w-4" /> : <Icon name="xCircle" className="h-4 w-4" />}
          Dismiss (no action needed)
        </button>
      </div>
    </Section>
  );
}

function ComplaintDetail({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(
    () =>
      api
        .get(`/admin/complaints/${id}`)
        .then(({ data: response }) => setData(response))
        .catch((err) => setError(getErrorMessage(err))),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  const close = async (action, note) => {
    const { data: response } = await api.patch(`/admin/complaints/${id}`, { action, note });
    setSuccess(response.message);
    await load();
  };

  if (error && !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{error}</Alert>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> Loading…
      </div>
    );
  }

  const { complaint: c, patient, target, appointment: a, review, otherComplaints, history } = data;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Complaints
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {c.urgent && c.status === 'open' && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Urgent</span>
          )}
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{COMPLAINT_LABELS[c.category] || c.category}</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold capitalize ${COMPLAINT_STATUS_STYLE[c.status]}`}>{c.status}</span>
        </div>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          About {target?.name || 'a deleted provider'} · reported {formatDateTime(c.createdAt)}
        </p>
        <SuccessNotice text={success} />

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <Section title="What the patient said" icon="flag">
              <p className="whitespace-pre-line text-slate-800 dark:text-slate-200">{c.description}</p>
              {c.adminNote && (
                <div className="mt-4 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 p-3 text-sm">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Note sent to the patient · {formatDateTime(c.closedAt)}</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{c.adminNote}</p>
                </div>
              )}
            </Section>

            {c.status === 'open' && <ClosePanel onClose={close} />}

            {a && (
              <Section title="The booking" icon="calendar">
                <Rows
                  rows={[
                    ['Type', a.type === 'lab' ? `Lab test${a.test ? `: ${a.test}` : ''}` : 'Doctor visit'],
                    ['Date', `${a.date} · ${a.slot}`],
                    ['Status', a.status],
                    ...(a.price != null ? [['Price', `₹${a.price}${a.homeCollection ? ' (home collection)' : ''}`]] : []),
                    ...(a.cancelledBy ? [['Cancelled by', `${a.cancelledBy}${a.cancelReason ? `: “${a.cancelReason}”` : ''}`]] : []),
                    ...(a.referredToHospital ? [['Referred to hospital', 'Yes']] : []),
                  ]}
                />
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">The patient&apos;s health note is not shown here on purpose.</p>
              </Section>
            )}

            {review && (
              <Section title="Patient's rating of this visit" icon="star">
                <Rows
                  rows={[
                    ['Overall', `${review.overall.toFixed(1)} / 5`],
                    ['Behaviour', review.behaviour],
                    ['Waiting time', review.waitTime],
                    ['Explanation', review.explanation],
                    ['Fair fee', review.feeFairness],
                  ]}
                />
                {review.comment && <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">“{review.comment}”</p>}
              </Section>
            )}

            <HistorySection history={history} />
          </div>

          <div className="space-y-6 lg:col-span-2">
            {target && (
              <Section title={target.type === 'Lab' ? 'Lab' : 'Doctor'} icon={target.type === 'Lab' ? 'flask' : 'stethoscope'}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{target.name}</p>
                  <StatusBadge status={target.verificationStatus} />
                </div>
                <div className="mt-3">
                  <Rows
                    rows={[
                      ['Contact', target.contact?.name],
                      ['Mobile', target.contact?.phone],
                      ['Email', target.contact?.email],
                      ...(target.type === 'DoctorProfile'
                        ? [['Rating', target.ratingCount ? `${target.ratingAvg.toFixed(1)} (${target.ratingCount})` : 'No ratings']]
                        : []),
                    ]}
                  />
                </div>
                <Link to={target.adminPath} className={`${btn.secondary} ${btn.sm} mt-4 w-full`}>
                  <Icon name="shieldCheck" className="h-4 w-4" />
                  Open review page (suspend from there)
                </Link>
              </Section>
            )}

            <Section title="Patient" icon="user">
              <Rows
                rows={[
                  ['Name', patient?.name],
                  ['Mobile', patient?.phone],
                  ['Email', patient?.email],
                ]}
              />
            </Section>

            <Section title={`Other complaints about them (${otherComplaints.length})`} icon="list">
              {otherComplaints.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">None.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {otherComplaints.map((o) => (
                    <li key={o.id}>
                      <Link to={`/admin/complaints/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-emerald-700 dark:hover:text-emerald-400">
                        <span>{COMPLAINT_LABELS[o.category] || o.category}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${COMPLAINT_STATUS_STYLE[o.status]}`}>{o.status}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

// A fresh page for every complaint id (so nothing from the previous complaint stays on screen)
export default function AdminComplaintDetail() {
  const { id } = useParams();
  return <ComplaintDetail key={id} id={id} />;
}
