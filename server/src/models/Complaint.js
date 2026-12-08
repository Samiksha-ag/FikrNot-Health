import mongoose from 'mongoose';
import { COMPLAINT_STATUS, COMPLAINT_CATEGORIES } from '../constants.js';

// Serious complaints go privately to admins - never shown publicly, never shown to the doctor or lab
const complaintSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // target can be a doctor or a lab; refPath picks the right collection
    targetType: { type: String, enum: ['DoctorProfile', 'Lab'], required: true },
    target: { type: mongoose.Schema.Types.ObjectId, refPath: 'targetType', required: true },

    // Every complaint is about a real booking, so nobody can complain about a doctor they never booked
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
    category: { type: String, enum: COMPLAINT_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },

    status: { type: String, enum: COMPLAINT_STATUS, default: 'open' },
    // What the admin did - shown to the patient
    adminNote: { type: String, trim: true, maxlength: 1000 },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    closedAt: Date,
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ patient: 1, createdAt: -1 });
complaintSchema.index({ targetType: 1, target: 1 });
// Only one open complaint per booking (the database enforces it, even if two requests arrive together)
complaintSchema.index(
  { appointment: 1 },
  { unique: true, partialFilterExpression: { status: 'open' }, name: 'one_open_complaint_per_appointment' }
);

export default mongoose.model('Complaint', complaintSchema);
