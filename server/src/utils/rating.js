import { Review, DoctorProfile } from '../models/index.js';
import { REVIEW_SCORES, REVIEW_WINDOW_DAYS } from '../constants.js';
import { todayIST, addDays, toDateString } from './date.js';

const oneDecimal = (n) => Math.round(n * 10) / 10;

// Average of each score for one doctor: { count, overall, behaviour, waitTime, explanation, feeFairness }
export const ratingSummary = async (doctorId, session = null) => {
  const [row] = await Review.aggregate([
    { $match: { doctor: doctorId } },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        overall: { $avg: '$overall' },
        ...Object.fromEntries(REVIEW_SCORES.map((key) => [key, { $avg: `$${key}` }])),
      },
    },
  ]).session(session);

  if (!row) return { count: 0, overall: 0, ...Object.fromEntries(REVIEW_SCORES.map((key) => [key, 0])) };
  return {
    count: row.count,
    overall: oneDecimal(row.overall),
    ...Object.fromEntries(REVIEW_SCORES.map((key) => [key, oneDecimal(row[key])])),
  };
};

// Recalculate the doctor's rating from all their reviews (always correct, even if two reviews arrive together)
export const refreshDoctorRating = async (doctorId, session = null) => {
  const summary = await ratingSummary(doctorId, session);
  await DoctorProfile.updateOne(
    { _id: doctorId },
    { $set: { ratingAvg: summary.overall, ratingCount: summary.count } },
    { session }
  );
  return summary;
};

// Can the patient rate this appointment? Only a completed doctor visit, within the rating window.
// Visits the doctor referred to a hospital are not rated: a doctor must never be punished
// with low stars for doing the safe thing.
export const isReviewable = (appointment) =>
  appointment.type === 'doctor' &&
  appointment.status === 'completed' &&
  !appointment.referredToHospital &&
  toDateString(appointment.date) >= addDays(todayIST(), -REVIEW_WINDOW_DAYS);
