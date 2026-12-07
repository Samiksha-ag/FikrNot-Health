import mongoose from 'mongoose';
import { TEST_CATEGORIES } from '../constants.js';

// Master list of tests (CBC, HbA1c, TSH...). Labs attach prices to these.
// The AI may only suggest tests that exist in this catalog.
const testCatalogSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // e.g. "HbA1c"
    category: { type: String, enum: TEST_CATEGORIES, required: true },
    description: { type: String, trim: true, maxlength: 300 }, // one simple line for patients
    aliases: [{ type: String, trim: true, lowercase: true }], // Hindi / common names, e.g. "sugar test"
  },
  { timestamps: true }
);

// Fast lookup when a patient searches by any alias
testCatalogSchema.index({ aliases: 1 });

export default mongoose.model('TestCatalog', testCatalogSchema);
