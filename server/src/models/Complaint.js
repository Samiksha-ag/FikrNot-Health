import mongoose from 'mongoose';
import { COMPLAINT_STATUS } from '../constants.js';

// Serious complaints go privately to admins - never shown publicly
const complaintSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // target can be a doctor or a lab; refPath picks the right collection
    targetType: { type: String, enum: ['DoctorProfile', 'Lab'], required: true },
    target: { type: mongoose.Schema.Types.ObjectId, refPath: 'targetType', required: true },

    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    status: { type: String, enum: COMPLAINT_STATUS, default: 'open' },
    adminNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Complaint', complaintSchema);
