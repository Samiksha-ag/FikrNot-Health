import mongoose from 'mongoose';
import { fileSchema, pointSchema } from './shared.js';
import { VERIFICATION_STATUS } from '../constants.js';

const labSchema = new mongoose.Schema(
  {
    // One lab per lab account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true }, // [longitude, latitude]

    // Registration details - admin checks these
    registrationNumber: { type: String, required: true, trim: true },
    registeredWith: { type: String, required: true, trim: true }, // e.g. State Clinical Establishments authority
    nablAccredited: { type: Boolean, default: false },

    documents: {
      registrationCertificate: { type: fileSchema, required: true },
      addressProof: fileSchema,
      photos: [fileSchema],
    },

    // Same verification workflow as doctors
    verificationStatus: { type: String, enum: VERIFICATION_STATUS, default: 'pending' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    verifiedAt: Date,
    reVerifyBy: Date,
  },
  { timestamps: true }
);

labSchema.index({ location: '2dsphere' });
labSchema.index({ verificationStatus: 1 });

export default mongoose.model('Lab', labSchema);
