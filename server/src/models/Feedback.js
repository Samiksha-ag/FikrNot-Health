import mongoose from 'mongoose';
import { ROLES, LANGUAGES, FEEDBACK_TYPES, FEEDBACK_STATUS } from '../constants.js';

// Optional feedback about the FikrNot app (from patients, providers or guests).
// Only the rating is required. It is shown on the home page only if the person allowed it
// AND an admin chose it.
const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // empty for guests
    role: { type: String, enum: [...ROLES, 'guest'], required: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    type: { type: String, enum: FEEDBACK_TYPES, default: 'other' },
    message: { type: String, trim: true, maxlength: 1000, default: '' }, // phone numbers / emails masked
    displayName: { type: String, trim: true, maxlength: 40 }, // name to show on the home page (optional)
    allowPublic: { type: Boolean, default: false }, // "FikrNot may show this on the home page"
    language: { type: String, enum: LANGUAGES, default: 'en' },

    // Admin side
    status: { type: String, enum: FEEDBACK_STATUS, default: 'new' },
    featured: { type: Boolean, default: false },
    featuredAt: Date,
  },
  { timestamps: true }
);

// Admin list (new first) and the home page list
feedbackSchema.index({ status: 1, createdAt: -1 });
feedbackSchema.index({ featured: 1, featuredAt: -1 });

export default mongoose.model('Feedback', feedbackSchema);
