import mongoose from 'mongoose';
import { fileSchema, pointSchema } from './shared.js';

// A clinic photo taken in the app, with the GPS position of the phone when it was taken.
// Admins compare that position with the map pin to check the clinic is real.
const clinicPhotoSchema = new mongoose.Schema(
  {
    file: { type: fileSchema, required: true },
    takenAt: { type: Date, default: Date.now },
    latitude: Number,
    longitude: Number,
  },
  { _id: false }
);

const clinicSchema = new mongoose.Schema(
  {
    // MVP: one clinic per doctor
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'DoctorProfile', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true }, // [longitude, latitude]
    photos: {
      type: [clinicPhotoSchema],
      validate: { validator: (list) => list.length >= 1 && list.length <= 4, message: '1 to 4 clinic photos' },
    },
    addressProof: { type: fileSchema, required: true }, // private
  },
  { timestamps: true }
);

// Enables $near / $geoNear queries: "verified clinics closest to me"
clinicSchema.index({ location: '2dsphere' });

export default mongoose.model('Clinic', clinicSchema);
