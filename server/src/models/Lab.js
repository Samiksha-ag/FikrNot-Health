import mongoose from 'mongoose';
import { fileSchema, pointSchema, timingSchema, sitePhotoSchema } from './shared.js';
import { VERIFICATION_STATUS } from '../constants.js';

const labSchema = new mongoose.Schema(
  {
    // One lab per lab account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true }, // [longitude, latitude]
    timings: {
      type: [timingSchema],
      validate: { validator: (list) => list.length >= 1, message: 'Add at least one opening time' },
    },

    // Registration details - the admin checks these
    registrationNumber: { type: String, required: true, trim: true, maxlength: 50 },
    registeredWith: { type: String, required: true, trim: true, maxlength: 150 }, // e.g. "Delhi Clinical Establishments Authority"
    nablAccredited: { type: Boolean, default: false },
    nablCertificateNumber: { type: String, trim: true, maxlength: 30 },

    // Private documents (signed links for admins only)
    documents: {
      registrationCertificate: { type: fileSchema, required: true },
      addressProof: { type: fileSchema, required: true },
    },
    // Public photos taken at the lab
    photos: {
      type: [sitePhotoSchema],
      validate: { validator: (list) => list.length >= 1 && list.length <= 4, message: '1 to 4 lab photos' },
    },

    // Same verification workflow as doctors
    verificationStatus: { type: String, enum: VERIFICATION_STATUS, default: 'pending' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    suspensionReason: { type: String, trim: true, maxlength: 500 },
    submittedAt: Date,
    verifiedAt: Date,
    reVerifyBy: Date,

    // Sample data created by scripts/seedDemo.js. Shown with a "Demo" badge, never a real lab.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

labSchema.index({ location: '2dsphere' });
labSchema.index({ verificationStatus: 1, submittedAt: 1 });

export default mongoose.model('Lab', labSchema);
