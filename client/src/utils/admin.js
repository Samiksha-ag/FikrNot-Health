// Helpers for the English-only admin screens.

// Badge colour for each admin action
export const ACTION_STYLE = {
  approve: 'bg-emerald-100 text-emerald-800',
  reinstate: 'bg-emerald-100 text-emerald-800',
  reject: 'bg-red-100 text-red-700',
  suspend: 'bg-slate-200 text-slate-700',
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
