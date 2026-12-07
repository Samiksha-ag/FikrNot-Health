import mongoose from 'mongoose';

// Small sub-schemas reused by several models.

// A file stored on Cloudinary. We keep publicId so we can delete/replace it later.
export const fileSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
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
