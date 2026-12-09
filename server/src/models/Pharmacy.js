import mongoose from 'mongoose';
import { fileSchema, pointSchema, timingSchema, sitePhotoSchema } from './shared.js';
import { VERIFICATION_STATUS, DELIVERY_RADIUS_KM } from '../constants.js';

// A medical store (chemist) that delivers medicines. Same verification workflow as labs:
// it gets orders only after an admin has checked its drug licence, its registered pharmacist
// and that the shop really exists.
const pharmacySchema = new mongoose.Schema(
  {
    // One store per pharmacy account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true }, // [longitude, latitude]
    timings: {
      type: [timingSchema],
      validate: { validator: (list) => list.length >= 1, message: 'Add at least one opening time' },
    },
    // How far the store delivers, in km
    deliveryRadiusKm: { type: Number, enum: DELIVERY_RADIUS_KM, required: true },

    // Retail drug licence (Form 20 / 21 under the Drugs and Cosmetics Rules) - the admin checks it
    drugLicenceNumber: { type: String, required: true, trim: true, maxlength: 60 },
    // Prescription medicines may only be given out by a registered pharmacist
    pharmacistName: { type: String, required: true, trim: true, maxlength: 80 },
    pharmacistRegistrationNumber: { type: String, required: true, trim: true, maxlength: 40 },
    pharmacyCouncil: { type: String, required: true, trim: true, maxlength: 120 }, // e.g. "Delhi Pharmacy Council"

    // Private documents (signed links for admins only)
    documents: {
      drugLicence: { type: fileSchema, required: true },
      pharmacistCertificate: { type: fileSchema, required: true },
      addressProof: { type: fileSchema, required: true },
    },
    // Public photos taken at the shop, with the phone's GPS position
    photos: {
      type: [sitePhotoSchema],
      validate: { validator: (list) => list.length >= 1 && list.length <= 4, message: '1 to 4 shop photos' },
    },

    verificationStatus: { type: String, enum: VERIFICATION_STATUS, default: 'pending' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    suspensionReason: { type: String, trim: true, maxlength: 500 },
    submittedAt: Date,
    verifiedAt: Date,
    reVerifyBy: Date,

    // Sample data created by scripts/seedDemo.js. Shown with a "Demo" badge, never a real store.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

pharmacySchema.index({ location: '2dsphere' });
pharmacySchema.index({ verificationStatus: 1, submittedAt: 1 });

export default mongoose.model('Pharmacy', pharmacySchema);
