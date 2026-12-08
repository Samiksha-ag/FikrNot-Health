import mongoose from 'mongoose';
import { Appointment, DoctorProfile, Review } from '../models/index.js';
import { httpError } from '../utils/booking.js';
import { ratingSummary, refreshDoctorRating, isReviewable } from '../utils/rating.js';
import { REVIEW_SCORES, REVIEW_WINDOW_DAYS } from '../constants.js';

const PAGE_SIZE = 10;

// A review as everyone sees it. No patient name: a public review must not reveal
// who visited which doctor (think of a skin or women's health clinic).
const reviewView = (r) => ({
  id: r._id,
  ...Object.fromEntries(REVIEW_SCORES.map((key) => [key, r[key]])),
  overall: r.overall,
  comment: r.comment,
  reply: r.doctorReply?.text ? { text: r.doctorReply.text, repliedAt: r.doctorReply.repliedAt } : null,
  createdAt: r.createdAt,
});

const reviewPage = async (doctorId, page) => {
  const [summary, rows] = await Promise.all([
    ratingSummary(doctorId),
    Review.find({ doctor: doctorId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE + 1) // one extra tells us if there is another page
      .lean(),
  ]);
  return { summary, reviews: rows.slice(0, PAGE_SIZE).map(reviewView), hasMore: rows.length > PAGE_SIZE };
};

// POST /api/reviews   (patient)  body: { appointmentId, behaviour, waitTime, explanation, feeFairness, comment }
export const createReview = async (req, res) => {
  const { appointmentId, comment } = req.body;

  const appointment = await Appointment.findOne({ _id: appointmentId, patient: req.user._id }).lean();
  if (!appointment) throw httpError(404, 'Appointment not found');
  if (appointment.type !== 'doctor') throw httpError(400, 'Only doctor visits can be rated');
  if (appointment.status !== 'completed') throw httpError(409, 'You can rate a visit only after it is completed');
  if (appointment.referredToHospital) throw httpError(409, 'Visits referred to a hospital cannot be rated');
  if (!isReviewable(appointment)) throw httpError(409, `Visits can be rated only within ${REVIEW_WINDOW_DAYS} days`);

  let review;
  let summary;
  try {
    // Save the review and the doctor's new average together
    await mongoose.connection.transaction(async (session) => {
      [review] = await Review.create(
        [
          {
            appointment: appointment._id,
            patient: req.user._id,
            doctor: appointment.doctor,
            ...Object.fromEntries(REVIEW_SCORES.map((key) => [key, req.body[key]])),
            comment: comment || undefined,
          },
        ],
        { session }
      );
      summary = await refreshDoctorRating(appointment.doctor, session);
    });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'You have already rated this visit');
    throw error;
  }

  res.status(201).json({ review: reviewView(review), rating: { avg: summary.overall, count: summary.count } });
};

// GET /api/doctors/:id/reviews?page=1   (public)
export const getDoctorReviews = async (req, res) => {
  const profile = await DoctorProfile.findOne({ _id: req.params.id, verificationStatus: 'verified' }).select('_id').lean();
  if (!profile) throw httpError(404, 'Doctor not found');
  res.json(await reviewPage(profile._id, Number(req.query.page) || 1));
};

// GET /api/reviews/doctor?page=1   (doctor) - the doctor's own reviews, to read and reply
export const getMyDoctorReviews = async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id }).select('_id verificationStatus').lean();
  if (!profile) return res.json({ summary: null, reviews: [], hasMore: false, verificationStatus: null });
  res.json({ ...(await reviewPage(profile._id, Number(req.query.page) || 1)), verificationStatus: profile.verificationStatus });
};

// PATCH /api/reviews/:id/reply   (doctor)  body: { text }  - add or edit a public reply
export const replyToReview = async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id }).select('_id').lean();
  if (!profile) throw httpError(404, 'Review not found');

  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, doctor: profile._id }, // a doctor can reply only to their own reviews
    { $set: { 'doctorReply.text': req.body.text, 'doctorReply.repliedAt': new Date() } },
    { new: true, runValidators: true }
  ).lean();
  if (!review) throw httpError(404, 'Review not found');

  res.json({ review: reviewView(review) });
};
