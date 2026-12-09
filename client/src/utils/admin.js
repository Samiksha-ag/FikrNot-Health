// Helpers for the English-only admin screens.

// Badge colour for each admin action
export const ACTION_STYLE = {
  approve: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
  reinstate: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
  reject: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400',
  suspend: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
  resolve_complaint: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
  dismiss_complaint: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
  feature_feedback: 'bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-300',
  unfeature_feedback: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
};

// App feedback types in plain English for admins
export const FEEDBACK_TYPE_LABELS = { suggestion: 'Idea', problem: 'Problem', praise: 'Praise', other: 'Other' };

// 'resolve_complaint' -> 'resolve complaint'
export const actionLabel = (action) => action.replaceAll('_', ' ');

// Complaint categories in plain English for admins (patients see translated text)
export const COMPLAINT_LABELS = {
  not_genuine: 'Not genuine (fake doctor / clinic / lab)',
  unsafe: 'Unsafe or unclean care',
  harassment: 'Harassment or misconduct',
  overcharged: 'Overcharged',
  rude: 'Rude behaviour',
  no_show: 'Closed / did not come',
  privacy: 'Shared patient details',
  other: 'Other',
};

export const COMPLAINT_STATUS_STYLE = {
  open: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300',
  resolved: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
  dismissed: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
};

// "8 Dec 2026, 09:30 pm"
export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '—';

// "250 m" or "1.4 km"
export const formatDistance = (metres) => (metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`);

// "today", "1 day ago", "5 days ago"
export const daysAgo = (date) => {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  if (days <= 0) return 'today';
  return days === 1 ? '1 day ago' : `${days} days ago`;
};
