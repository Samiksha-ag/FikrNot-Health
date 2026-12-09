import mongoose from 'mongoose';
import { Feedback, AuditLog } from '../models/index.js';
import { httpError } from '../utils/booking.js';
import { maskPersonalInfo } from '../utils/aiSafety.js';
import { MAX_FEATURED_FEEDBACK } from '../constants.js';
import { demoPatientScope } from '../services/demo.js';

const MIN_PUBLIC_MESSAGE = 10; // a home-page quote needs real words, not just a rating

// POST /api/feedback   (anyone; logged-in users are linked to their account)
export const createFeedback = async (req, res) => {
  const { rating, type, message, displayName, allowPublic, language } = req.body;
  await Feedback.create({
    user: req.user?._id,
    role: req.user?.role || 'guest',
    rating,
    type: type || 'other',
    // Phone numbers, emails and ID numbers never get stored (or shown on the home page)
    message: maskPersonalInfo(message || ''),
    displayName: displayName ? maskPersonalInfo(displayName) : undefined,
    allowPublic: Boolean(allowPublic),
    language: language || req.user?.preferredLanguage || 'en',
  });
  res.status(201).json({ message: 'Thank you for your feedback' });
};

// GET /api/feedback/public   the feedback an admin chose for the home page
export const getPublicFeedback = async (req, res) => {
  const items = await Feedback.find({ featured: true, allowPublic: true })
    .sort({ featuredAt: -1 })
    .limit(MAX_FEATURED_FEEDBACK)
    .lean();
  res.json({
    feedback: items.map((f) => ({
      id: f._id,
      rating: f.rating,
      message: f.message,
      name: f.displayName || null, // the client shows "A FikrNot user" when empty
      role: f.role,
      createdAt: f.createdAt,
    })),
  });
};

// ----- Admin -----

export const countNewFeedback = (scope = {}) => Feedback.countDocuments({ ...scope, status: 'new' });

// GET /api/admin/feedback?status=new|all
export const listFeedback = async (req, res) => {
  // A demo admin sees only feedback from demo accounts
  const scope = await demoPatientScope(req.user, 'user');
  const filter = req.query.status === 'all' ? scope : { ...scope, status: 'new' };
  const [items, featuredCount] = await Promise.all([
    Feedback.find(filter).sort({ createdAt: -1 }).limit(100).populate('user', 'name').lean(),
    Feedback.countDocuments({ featured: true }),
  ]);
  res.json({
    featuredCount,
    maxFeatured: MAX_FEATURED_FEEDBACK,
    feedback: items.map((f) => ({
      id: f._id,
      rating: f.rating,
      type: f.type,
      message: f.message,
      displayName: f.displayName || null,
      allowPublic: f.allowPublic,
      role: f.role,
      userName: f.user?.name || null,
      language: f.language,
      status: f.status,
      featured: f.featured,
      canFeature: f.allowPublic && f.message.length >= MIN_PUBLIC_MESSAGE,
      createdAt: f.createdAt,
    })),
  });
};

// PATCH /api/admin/feedback/:id   { status: 'read' | 'new' } and/or { featured: true | false }
// Showing or hiding feedback on the public home page is saved in the audit log.
export const updateFeedback = async (req, res) => {
  const { status, featured } = req.body;
  // The home page is public and real: the demo admin cannot change it
  if (req.user.isDemo) throw httpError(403, 'The demo admin cannot change feedback or the home page');
  let updated;

  await mongoose.connection.transaction(async (session) => {
    const item = await Feedback.findById(req.params.id).session(session);
    if (!item) throw httpError(404, 'Feedback not found');

    if (status) item.status = status;

    if (featured !== undefined && featured !== item.featured) {
      if (featured) {
        if (!item.allowPublic) throw httpError(400, 'The person did not allow this to be shown publicly');
        if (item.message.length < MIN_PUBLIC_MESSAGE) throw httpError(400, 'Only feedback with a written message can be shown');
        const count = await Feedback.countDocuments({ featured: true }).session(session);
        if (count >= MAX_FEATURED_FEEDBACK) {
          throw httpError(409, `The home page shows up to ${MAX_FEATURED_FEEDBACK}. Remove one first.`);
        }
        item.featuredAt = new Date();
        item.status = 'read';
      }
      item.featured = featured;
      await AuditLog.create(
        [{ admin: req.user._id, action: featured ? 'feature_feedback' : 'unfeature_feedback', targetType: 'Feedback', targetId: item._id }],
        { session }
      );
    }

    updated = await item.save({ session });
  });

  res.json({ message: 'Feedback updated', status: updated.status, featured: updated.featured });
};
