import mongoose from 'mongoose';
import { fileSchema, pointSchema } from './shared.js';
import { ORDER_STATUS, QUOTE_STATUS, DECLINE_REASONS } from '../constants.js';

function isQuoted() {
  return this.status === 'quoted';
}

// One store's answer to an order request
const quoteSchema = new mongoose.Schema(
  {
    pharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy', required: true },
    distanceKm: { type: Number, min: 0 }, // store -> patient, when the request was sent
    status: { type: String, enum: QUOTE_STATUS, default: 'waiting' },

    // status 'quoted'
    medicinesTotal: { type: Number, min: 0, max: 100000, required: [isQuoted, 'Medicines total is required'] },
    deliveryCharge: { type: Number, min: 0, max: 500, required: [isQuoted, 'Delivery charge is required'] },
    deliveryMinutes: { type: Number, min: 10, max: 1440, required: [isQuoted, 'Delivery time is required'] },
    allAvailable: { type: Boolean, default: true }, // false: some medicines are missing (see note)
    note: { type: String, trim: true, maxlength: 300 },
    // Legal safety: a quote exists only if the store's registered pharmacist checked the
    // prescription and it has no Schedule X / narcotic (NDPS) medicine
    pharmacistChecked: {
      type: Boolean,
      validate: { validator: function (v) { return this.status !== 'quoted' || v === true; }, message: 'The pharmacist must check the prescription' },
    },

    // status 'declined'
    declineReason: { type: String, enum: DECLINE_REASONS },

    respondedAt: Date,
  },
  { _id: false }
);

const medicineOrderSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Private photo (signed links only). Removed after delivery / cancel: see services/medicineOrders.js
    prescription: fileSchema,
    prescriptionDeleteAt: Date,
    prescriptionDeleted: { type: Boolean, default: false },
    // Demo orders share one sample image, which is never deleted from storage
    prescriptionIsSample: { type: Boolean, default: false },

    note: { type: String, trim: true, maxlength: 300 }, // e.g. "only the first 2 medicines"
    // Shared with the chosen store only, after the patient confirms
    deliveryAddress: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true }, // where to deliver: [longitude, latitude]

    quotes: {
      type: [quoteSchema],
      validate: { validator: (list) => list.length >= 1, message: 'No store to send the request to' },
    },
    chosenPharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy' },

    status: { type: String, enum: ORDER_STATUS, default: 'requested' },
    confirmedAt: Date,
    packedAt: Date,
    outForDeliveryAt: Date,
    // Filled in when the store sends the order out: who brings it and roughly when.
    // The patient sees the number only while the order is on the way.
    deliveryPerson: {
      name: { type: String, trim: true, maxlength: 60 },
      phone: { type: String, match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'] },
    },
    expectedBy: Date,
    deliveredAt: Date,
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ['patient', 'pharmacy', 'system'] },
    cancelReason: { type: String, trim: true, maxlength: 300 },

    // Safety: no order can exist unless the danger-sign checklist was passed
    redFlagChecked: {
      type: Boolean,
      required: true,
      validate: { validator: (v) => v === true, message: 'Red-flag checklist must be completed' },
    },
  },
  { timestamps: true }
);

medicineOrderSchema.index({ patient: 1, createdAt: -1 });
medicineOrderSchema.index({ 'quotes.pharmacy': 1, createdAt: -1 });
medicineOrderSchema.index({ status: 1, createdAt: 1 });
medicineOrderSchema.index({ prescriptionDeleteAt: 1 }, { partialFilterExpression: { prescriptionDeleted: false } });

export default mongoose.model('MedicineOrder', medicineOrderSchema);
