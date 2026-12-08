import { WEEK_DAYS } from '../constants.js';

// FikrNot works in Indian time. Dates are handled as "YYYY-MM-DD" strings in IST
// and stored as midnight UTC of that calendar day, so the weekday never shifts.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// "2026-12-08" for today in India
export const todayIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

// "14:35" right now in India
export const nowTimeIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(11, 16);

export const toDate = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

export const toDateString = (date) => new Date(date).toISOString().slice(0, 10);

export const addDays = (dateString, days) => toDateString(toDate(dateString).getTime() + days * 86400000);

// "Mon" ... "Sun" for a "YYYY-MM-DD" string
export const weekdayOf = (dateString) => WEEK_DAYS[(toDate(dateString).getUTCDay() + 6) % 7];
