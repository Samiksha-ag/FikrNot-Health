// Adds (or updates) the master list of lab tests. Safe to run many times.
// Usage (from the server folder):  npm run seed-tests
//
// Aliases let patients search in their own words: Hindi, Hinglish or common names.
// The AI assistant (Day 5) may only suggest tests from this list.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { TestCatalog } from '../src/models/index.js';

dotenv.config({ quiet: true });

export const TESTS = [
  // Blood
  { name: 'CBC (Complete Blood Count)', category: 'Blood', description: 'Checks red cells, white cells and platelets. Common for fever, weakness or infection.', aliases: ['cbc', 'complete blood count', 'blood test', 'khoon ki jaanch', 'खून की जाँच', 'सीबीसी'] },
  { name: 'Hemoglobin (Hb)', category: 'Blood', description: 'Measures haemoglobin to check for anaemia (low blood).', aliases: ['hb', 'hemoglobin', 'haemoglobin', 'khoon ki kami', 'खून की कमी', 'हीमोग्लोबिन'] },
  { name: 'ESR', category: 'Blood', description: 'A general sign of inflammation or infection in the body.', aliases: ['esr', 'erythrocyte sedimentation rate', 'ईएसआर'] },
  { name: 'CRP (C-Reactive Protein)', category: 'Blood', description: 'Shows if there is infection or inflammation.', aliases: ['crp', 'c reactive protein', 'सीआरपी'] },
  { name: 'Dengue NS1 Antigen', category: 'Blood', description: 'Early test for dengue in the first days of fever.', aliases: ['dengue', 'ns1', 'dengue test', 'डेंगू'] },
  { name: 'Malaria Antigen', category: 'Blood', description: 'Rapid test for malaria.', aliases: ['malaria', 'malaria test', 'मलेरिया'] },
  { name: 'Typhoid (Widal)', category: 'Blood', description: 'Older test used to check for typhoid fever.', aliases: ['widal', 'typhoid', 'typhoid test', 'टाइफाइड', 'मियादी बुखार'] },
  { name: 'Platelet Count', category: 'Blood', description: 'Counts platelets, often checked in dengue.', aliases: ['platelet', 'platelets', 'प्लेटलेट'] },

  // Diabetes
  { name: 'Fasting Blood Sugar (FBS)', category: 'Diabetes', description: 'Blood sugar after 8–10 hours without food.', aliases: ['fbs', 'fasting sugar', 'sugar test', 'khali pet sugar', 'शुगर', 'खाली पेट शुगर'] },
  { name: 'Post Prandial Blood Sugar (PPBS)', category: 'Diabetes', description: 'Blood sugar 2 hours after a meal.', aliases: ['ppbs', 'pp sugar', 'khane ke baad sugar', 'खाने के बाद शुगर'] },
  { name: 'Random Blood Sugar (RBS)', category: 'Diabetes', description: 'Blood sugar at any time of day.', aliases: ['rbs', 'random sugar', 'sugar', 'शुगर'] },
  { name: 'HbA1c', category: 'Diabetes', description: 'Average blood sugar of the last 3 months.', aliases: ['hba1c', 'a1c', 'glycated hemoglobin', '3 mahine ki sugar', 'तीन महीने की शुगर'] },

  // Thyroid
  { name: 'TSH', category: 'Thyroid', description: 'First test to check how the thyroid is working.', aliases: ['tsh', 'thyroid', 'thyroid test', 'थायराइड'] },
  { name: 'Thyroid Profile (T3, T4, TSH)', category: 'Thyroid', description: 'Full thyroid check.', aliases: ['t3 t4 tsh', 'thyroid profile', 'थायराइड प्रोफाइल'] },

  // Heart
  { name: 'Lipid Profile', category: 'Heart', description: 'Cholesterol and fats in the blood, for heart health.', aliases: ['lipid', 'cholesterol', 'lipid profile', 'कोलेस्ट्रॉल'] },
  { name: 'ECG', category: 'Heart', description: 'Records the heart’s electrical activity. Takes a few minutes.', aliases: ['ecg', 'ekg', 'dil ki jaanch', 'ईसीजी', 'दिल की जाँच'] },

  // Liver
  { name: 'LFT (Liver Function Test)', category: 'Liver', description: 'Checks how well the liver is working.', aliases: ['lft', 'liver test', 'liver function', 'jigar', 'लिवर', 'जिगर'] },

  // Kidney
  { name: 'KFT (Kidney Function Test)', category: 'Kidney', description: 'Checks how well the kidneys are working.', aliases: ['kft', 'rft', 'kidney test', 'kidney function', 'गुर्दे', 'किडनी'] },
  { name: 'Serum Creatinine', category: 'Kidney', description: 'A key kidney health marker.', aliases: ['creatinine', 'क्रिएटिनिन'] },
  { name: 'Uric Acid', category: 'Kidney', description: 'High levels can cause joint pain (gout).', aliases: ['uric acid', 'यूरिक एसिड'] },

  // Urine
  { name: 'Urine Routine', category: 'Urine', description: 'Basic urine check for infection, sugar and protein.', aliases: ['urine', 'urine test', 'peshab ki jaanch', 'पेशाब की जाँच'] },
  { name: 'Urine Culture', category: 'Urine', description: 'Finds the germ causing a urine infection.', aliases: ['urine culture', 'uti test', 'यूरिन कल्चर'] },

  // Vitamin
  { name: 'Vitamin D', category: 'Vitamin', description: 'Low levels can cause tiredness and bone pain.', aliases: ['vitamin d', 'vit d', 'विटामिन डी'] },
  { name: 'Vitamin B12', category: 'Vitamin', description: 'Low levels can cause weakness and tingling.', aliases: ['vitamin b12', 'b12', 'विटामिन बी12'] },

  // Other
  { name: 'Serum Calcium', category: 'Other', description: 'Calcium level in the blood, for bones and muscles.', aliases: ['calcium', 'कैल्शियम'] },
  { name: 'Iron Studies', category: 'Other', description: 'Checks iron stores, often with anaemia.', aliases: ['iron', 'ferritin', 'आयरन'] },
];

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in server/.env');
  await mongoose.connect(process.env.MONGO_URI);

  const result = await TestCatalog.bulkWrite(
    TESTS.map((test) => ({
      updateOne: { filter: { name: test.name }, update: { $set: test }, upsert: true },
    }))
  );
  console.log(`Tests: ${result.upsertedCount} added, ${result.modifiedCount} updated, ${TESTS.length} total in the list.`);
  await mongoose.disconnect();
};

// Run only when called directly (not when imported)
if (process.argv[1]?.endsWith('seedTests.js')) {
  run().catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  });
}
