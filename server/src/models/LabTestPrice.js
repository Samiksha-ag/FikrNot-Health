import mongoose from 'mongoose';

// The price one lab charges for one test
const labTestPriceSchema = new mongoose.Schema(
  {
    lab: { type: mongoose.Schema.Types.ObjectId, ref: 'Lab', required: true },
    test: { type: mongoose.Schema.Types.ObjectId, ref: 'TestCatalog', required: true },
    price: { type: Number, required: true, min: 0, max: 100000 },
    reportTimeHours: { type: Number, required: true, min: 1, max: 720 },
    homeCollection: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// A lab can list each test only once
labTestPriceSchema.index({ lab: 1, test: 1 }, { unique: true });
// "Cheapest labs for this test"
labTestPriceSchema.index({ test: 1, price: 1 });

export default mongoose.model('LabTestPrice', labTestPriceSchema);
