import mongoose from 'mongoose';
import { APPOINTMENT_TYPES, APPOINTMENT_STATUS } from '../constants.js';

// Which fields are required depends on the appointment type
function isDoctorVisit() {
  return this.type === 'doctor';
}
function isLabVisit() {
  return this.type === 'lab';
}

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: APPOINTMENT_TYPES, required: true },

    // type 'doctor' -> doctor is required
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: [isDoctorVisit, 'Doctor is required for a doctor appointment'],
    },
    // type 'lab' -> lab and test are required
    lab: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lab',
      required: [isLabVisit, 'Lab is required for a lab appointment'],
    },
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestCatalog',
      required: [isLabVisit, 'Test is required for a lab appointment'],
    },
    // Lab bookings: the price when booked (the lab may change it later), and home sample collection
    price: { type: Number, min: 0, required: [isLabVisit, 'Price is required for a lab appointment'] },
    homeCollection: { type: Boolean, default: false },
    // Shared with the lab only after it accepts the booking
    collectionAddress: {
      type: String,
      trim: true,
      maxlength: 300,
      required: [
        function () {
          return this.homeCollection === true;
        },
        'Address is required for home collection',
      ],
    },

    date: { type: Date, required: true },
    // The clinic session the patient will come in, e.g. "10:00-13:00" (most local clinics
    // see patients in order of arrival within a session, not in fixed 15-minute slots)
    slot: { type: String, required: true, trim: true },
    symptomsNote: { type: String, trim: true, maxlength: 500 },

    status: { type: String, enum: APPOINTMENT_STATUS, default: 'requested' },
    cancelReason: { type: String, trim: true, maxlength: 300 },
    cancelledBy: { type: String, enum: ['patient', 'doctor', 'lab'] },
    // Doctor's note when referring the patient to a hospital
    doctorNote: { type: String, trim: true, maxlength: 300 },

    // Safety: no booking can exist unless the red-flag checklist was passed
    redFlagChecked: {
      type: Boolean,
      required: true,
      validate: { validator: (v) => v === true, message: 'Red-flag checklist must be completed' },
    },
    referredToHospital: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Dashboards: "my appointments", "this doctor's requests", "this lab's bookings"
appointmentSchema.index({ patient: 1, date: -1 });
appointmentSchema.index({ doctor: 1, status: 1, date: 1 });
// Doctor dashboard: all of one doctor's visits by date
appointmentSchema.index({ doctor: 1, date: -1 });
appointmentSchema.index({ lab: 1, status: 1, date: 1 });

export default mongoose.model('Appointment', appointmentSchema);
