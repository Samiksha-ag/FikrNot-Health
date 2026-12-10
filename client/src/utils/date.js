// FikrNot works in Indian time. Dates are "YYYY-MM-DD" strings (same as the server).
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const todayIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

export const nowTimeIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(11, 16);

const toDate = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

export const addDays = (dateString, days) =>
  new Date(toDate(dateString).getTime() + days * 86400000).toISOString().slice(0, 10);

// "Mon" ... "Sun"
export const weekdayOf = (dateString) => WEEK_DAYS[(toDate(dateString).getUTCDay() + 6) % 7];

// "Tue, 8 Dec" (English) or "मंगल, 8 दिस॰" (Hindi)
export const formatDay = (dateString, language, options = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  toDate(dateString).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { ...options, timeZone: 'UTC' });

// All clinic sessions on a given day, e.g. ["10:00-13:00", "17:00-20:00"], in time order
export const sessionsOn = (timings = [], day) =>
  timings
    .filter((t) => t.day === day)
    .sort((a, b) => a.open.localeCompare(b.open))
    .map((t) => `${t.open}-${t.close}`);

export const prettySlot = (slot) => slot.replace('-', ' – ');

// A timestamp (e.g. verifiedAt) as "8 Dec 2026", or "—" when missing
export const formatLongDate = (value, language) =>
  value
    ? new Date(value).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : '—';

// A moment (e.g. when an order was placed) as "9 Dec, 4:30 pm", in Indian time
export const formatDateTime = (value, language) =>
  value
    ? new Date(value).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '—';

// Just the time, e.g. "4:30 pm", in Indian time (for "expected by")
export const formatTime = (value, language) =>
  value
    ? new Date(value).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '—';

// Days in the next `daysAhead` days when a place is open, with the sessions not yet over.
// e.g. [{ date: '2026-12-08', offset: 0, sessions: ['10:00-13:00'] }, ...]
export const openDays = (timings, daysAhead) => {
  const today = todayIST();
  const now = nowTimeIST();
  const list = [];
  for (let i = 0; i < daysAhead; i += 1) {
    const date = addDays(today, i);
    const sessions = sessionsOn(timings, weekdayOf(date)).filter((s) => date !== today || s.split('-')[1] > now);
    if (sessions.length) list.push({ date, sessions, offset: i });
  }
  return list;
};
