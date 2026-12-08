import { Appointment } from '../models/index.js';
import { BOOKING_DAYS_AHEAD, MAX_ACTIVE_BOOKINGS } from '../constants.js';
import { todayIST, nowTimeIST, toDate, addDays, weekdayOf } from './date.js';

// Rules shared by doctor visits and lab test bookings.

export const ACTIVE_STATUSES = ['requested', 'accepted'];

export const httpError = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });

// Any danger sign means "go to a hospital", never a booking. Nothing is saved.
export const RED_FLAG_RESPONSE = {
  code: 'RED_FLAG',
  message: 'This may be an emergency. Please call 108 or go to the nearest hospital now.',
};

// The date must be today .. today + 13 days, on a day the place is open, in one of its sessions,
// and (for today) the session must not be over yet. Throws a 400 otherwise.
export const checkBookingTime = (timings, date, slot) => {
  const today = todayIST();
  if (date < today || date > addDays(today, BOOKING_DAYS_AHEAD - 1)) {
    throw httpError(400, `Choose a date within the next ${BOOKING_DAYS_AHEAD} days`);
  }
  const session = timings.find((t) => t.day === weekdayOf(date) && `${t.open}-${t.close}` === slot);
  if (!session) throw httpError(400, 'It is not open at this time. Please choose another time.');
  if (date === today && session.close <= nowTimeIST()) {
    throw httpError(400, 'This session is already over today. Please choose another time.');
  }
};

// Limits that stop spam and fake bookings: no duplicate on the same day, and at most
// MAX_ACTIVE_BOOKINGS upcoming bookings of each type (doctor visits / lab tests).
// sameDay: extra filter that defines a duplicate, e.g. { doctor: id } or { lab: id, test: id }
export const checkPatientLimits = async ({ patientId, type, date, sameDay, duplicateMessage }) => {
  const activeFilter = {
    patient: patientId,
    type,
    status: { $in: ACTIVE_STATUSES },
    date: { $gte: toDate(todayIST()) },
  };
  const [activeCount, duplicate] = await Promise.all([
    Appointment.countDocuments(activeFilter),
    Appointment.exists({ ...activeFilter, ...sameDay, date: toDate(date) }),
  ]);
  if (duplicate) throw httpError(409, duplicateMessage);
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    const what = type === 'lab' ? 'lab bookings' : 'visits';
    throw httpError(409, `You can have at most ${MAX_ACTIVE_BOOKINGS} upcoming ${what}. Cancel one to book another.`);
  }
};
