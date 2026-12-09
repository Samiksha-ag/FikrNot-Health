import { useState } from 'react';
import { getErrorMessage } from '../../api/client';
import TextAreaField from '../TextAreaField';
import Alert from '../ui/Alert';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import { btn, card } from '../ui/styles';
import { ACTION_STYLE, actionLabel, formatDateTime, formatDistance } from '../../utils/admin';

// Building blocks shared by the admin doctor review and lab review pages (English only).

export function Section({ title, icon, children, aside }) {
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
          <Icon name={icon} className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Rows({ rows }) {
  return (
    <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5">
          <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
          <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

// A private document (signed link) or a public photo, opens full size in a new tab
export function DocImage({ src, label }) {
  if (!src) {
    return (
      <div className="grid aspect-4/3 place-items-center rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-sm text-slate-400">
        {label}: missing
      </div>
    );
  }
  return (
    <figure className="space-y-1.5">
      <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <img src={src} alt={label} className="aspect-4/3 w-full object-contain transition hover:scale-[1.02]" />
      </a>
      <figcaption className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</figcaption>
    </figure>
  );
}

export function RefreshLinksButton({ onClick, refreshing }) {
  return (
    <button type="button" onClick={onClick} disabled={refreshing} className={`${btn.ghost} h-9 px-3 text-sm`}>
      {refreshing ? <Spinner className="h-4 w-4" /> : <Icon name="refresh" className="h-4 w-4" />}
      Refresh links
    </button>
  );
}

export function PrivateLinksNote({ minutes }) {
  return (
    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
      Private files. These links expire in {minutes} minutes. Use “Refresh links” if an image stops loading. Never download or
      share them.
    </p>
  );
}

// Site photos with how far the phone was from the map pin when they were added
export function PhotoGrid({ photos, altPrefix, who }) {
  return (
    <>
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <figure key={photo.url || index} className="space-y-1.5">
            <a href={photo.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <img src={photo.url} alt={`${altPrefix} ${index + 1}`} className="aspect-square w-full object-cover" />
            </a>
            <figcaption
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                photo.nearPin === null
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  : photo.nearPin
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                    : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
              }`}
            >
              {photo.nearPin === null ? 'No phone location' : `${formatDistance(photo.distanceFromPinMetres)} from pin`}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Distance = where the {who}&apos;s phone was when adding photos vs. the map pin. Far away is a warning sign.
      </p>
    </>
  );
}

// Checklist + approve / reject / suspend / reinstate.
// onAct(action, reason) must return a promise; it throws if the server refuses.
export function DecisionPanel({ status, checklist, onAct, confirmText, who, currentReason, reVerifyBy, rejectPlaceholder }) {
  const [checked, setChecked] = useState({});
  const [reasonFor, setReasonFor] = useState(null); // 'reject' | 'suspend' | null
  const [reason, setReason] = useState('');
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');

  const allChecked = checklist.every((_, index) => checked[index]);

  const run = async (action) => {
    if (confirmText[action] && !window.confirm(confirmText[action])) return;
    setActing(true);
    setError('');
    try {
      await onAct(action, reason.trim() || undefined);
      setReasonFor(null);
      setReason('');
      setChecked({});
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  return (
    <Section title="Decision" icon="shieldCheck">
      {status === 'pending' && (
        <ul className="mb-5 space-y-2.5">
          {checklist.map((item, index) => (
            <li key={item}>
              <label className="flex cursor-pointer gap-3 text-sm text-slate-700 dark:text-slate-300">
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
            label={reasonFor === 'reject' ? `Why are you rejecting? (the ${who} sees this)` : 'Why are you suspending?'}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            placeholder={reasonFor === 'reject' ? rejectPlaceholder : 'e.g. Serious complaint under investigation'}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => run(reasonFor)}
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
              <button type="button" onClick={() => run('approve')} disabled={acting || !allChecked} className={`${btn.primary} ${btn.md} w-full`}>
                {acting ? <Spinner className="h-4 w-4" /> : <Icon name="shieldCheck" className="h-4 w-4" />}
                Approve
              </button>
              {!allChecked && <p className="text-xs text-slate-500 dark:text-slate-400">Tick every check above to enable Approve.</p>}
              <button type="button" onClick={() => setReasonFor('reject')} className={`${btn.secondary} ${btn.md} w-full text-red-700 dark:text-red-400`}>
                Reject
              </button>
            </>
          )}
          {status === 'verified' && (
            <button type="button" onClick={() => setReasonFor('suspend')} className={`${btn.secondary} ${btn.md} w-full text-red-700 dark:text-red-400`}>
              Suspend
            </button>
          )}
          {status === 'suspended' && (
            <button type="button" onClick={() => run('reinstate')} disabled={acting} className={`${btn.primary} ${btn.md} w-full`}>
              Reinstate
            </button>
          )}
          {status === 'rejected' && <p className="text-sm text-slate-600 dark:text-slate-400">Rejected. The {who} can fix the problems and apply again.</p>}
          {currentReason && (
            <p className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="font-semibold">Reason:</span> {currentReason}
            </p>
          )}
          {reVerifyBy && status === 'verified' && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Re-verification due by {formatDateTime(reVerifyBy)}</p>
          )}
        </div>
      )}
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
    </Section>
  );
}

export function AccountSection({ user }) {
  return (
    <Section title="Account" icon="user">
      <Rows
        rows={[
          ['Name', user?.name],
          ['Mobile', `${user?.phone || '—'} ${user?.phoneVerified ? '✓' : '(not verified)'}`],
          ['Email', `${user?.email || '—'} ${user?.emailVerified ? '✓' : '(not verified)'}`],
          ['Joined', formatDateTime(user?.createdAt)],
        ]}
      />
    </Section>
  );
}

export function HistorySection({ history }) {
  return (
    <Section title="History" icon="list">
      {history.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No admin actions yet.</p>
      ) : (
        <ol className="space-y-3">
          {history.map((entry, index) => (
            <li key={index} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ACTION_STYLE[entry.action] || 'bg-slate-100 dark:bg-slate-800'}`}>
                  {actionLabel(entry.action)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  by {entry.admin} · {formatDateTime(entry.timestamp)}
                </span>
              </div>
              {entry.reason && <p className="mt-1 text-slate-700 dark:text-slate-300">{entry.reason}</p>}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

export function SuccessNotice({ text }) {
  if (!text) return null;
  return (
    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
      <Icon name="checkCircle" className="h-4 w-4" />
      {text}
    </div>
  );
}
