import mongoose from 'mongoose';

// Small sub-schemas reused by several models.

// A file stored on Cloudinary.
// - Public files (clinic photos) keep a permanent `url`.
// - Private files (Aadhaar, selfie, address proof) have NO url: admins get a
//   short-lived signed link generated on demand from `publicId`.
export const fileSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true },
    url: String,
    format: String, // e.g. "jpg" - needed to build signed links for private files
    resourceType: { type: String, default: 'image' },
    isPrivate: { type: Boolean, default: false },
  },
  { _id: false }
);

// GeoJSON Point. IMPORTANT: coordinates are [longitude, latitude] - not the other way round.
export const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (c) =>
          Array.isArray(c) &&
          c.length === 2 &&
          c[0] >= -180 && c[0] <= 180 && // longitude
          c[1] >= -90 && c[1] <= 90, // latitude
        message: 'Location must be [longitude, latitude] with valid ranges',
      },
    },
  },
  { _id: false }
);

// Opening hours, e.g. { day: 'Mon', open: '10:00', close: '14:00' }
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const timingSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    open: { type: String, required: true, match: [TIME_REGEX, 'Use HH:MM format'] },
    close: { type: String, required: true, match: [TIME_REGEX, 'Use HH:MM format'] },
  },
  { _id: false }
);

// A photo of a clinic or lab taken in the app, with the GPS position of the phone when it was taken.
// Admins compare that position with the map pin to check the place is real.
export const sitePhotoSchema = new mongoose.Schema(
  {
    file: { type: fileSchema, required: true },
    takenAt: { type: Date, default: Date.now },
    latitude: Number,
    longitude: Number,
  },
  { _id: false }
);
