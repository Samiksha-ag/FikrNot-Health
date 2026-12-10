// Adds DEMO doctors, clinics, labs, lab prices and medical stores around a few Delhi neighbourhoods,
// so the live site is not empty. Everything is clearly marked isDemo: true and shown
// with a "Demo" badge. No real doctor's or lab's data is used.
//
// Run from the server folder:
//   npm run seed-demo                  add or update the demo data (safe to run again)
//   npm run seed-demo -- --remove      delete all demo data (and bookings with demo providers)
//   npm run seed-demo -- --rotate-passwords
//                                      also give EXISTING demo accounts new random passwords
//                                      (run once one-click demo login is live, so old shared
//                                      demo passwords stop working)
//
// Demo accounts have random passwords that nobody knows. Evaluators use the one-click
// "Try demo" buttons on the login page instead (server/.env: DEMO_LOGIN=on), which only
// ever show demo data. See src/services/demo.js.
// Run `npm run seed-tests` first: lab prices need the test catalog.
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User, DoctorProfile, Clinic, Lab, LabTestPrice, TestCatalog, Appointment, Review, Complaint, Feedback, Otp, Pharmacy, MedicineOrder } from '../src/models/index.js';
import { DEMO_LOGINS, DEMO_SAMPLE_PATIENT, DEMO_APPLICANTS } from '../src/services/demo.js';
import { deletePrescription } from '../src/services/medicineOrders.js';

dotenv.config({ quiet: true });

// The demo doctor and lab used by the one-click login
const DEMO_DOCTOR_LOGIN = DEMO_LOGINS.doctor;
const DEMO_LAB_LOGIN = DEMO_LOGINS.lab;

// example.com is reserved for examples, so no real inbox ever gets a demo email.
// Phone numbers start with 90000 and are never sent real SMS (SMS_PROVIDER=demo).
const doctorEmail = (n) => (n === 1 ? DEMO_DOCTOR_LOGIN : `demo.doctor${n}@example.com`);
const labEmail = (n) => (n === 1 ? DEMO_LAB_LOGIN : `demo.lab${n}@example.com`);
const doctorPhone = (n) => `90000001${String(n).padStart(2, '0')}`;
const labPhone = (n) => `90000002${String(n).padStart(2, '0')}`;

// Low-income urban neighbourhoods in Delhi (approximate centre points)
const AREAS = {
  paharganj: { name: 'Paharganj', lat: 28.6448, lng: 77.2167 },
  laxmiNagar: { name: 'Laxmi Nagar', lat: 28.6304, lng: 77.2773 },
  seelampur: { name: 'Seelampur', lat: 28.668, lng: 77.269 },
  kotla: { name: 'Kotla Mubarakpur', lat: 28.5733, lng: 77.2265 },
  govindpuri: { name: 'Govindpuri', lat: 28.537, lng: 77.263 },
  sangamVihar: { name: 'Sangam Vihar', lat: 28.4996, lng: 77.244 },
};

// Small offsets so clinics in the same area are not on top of each other
const near = (area, dLat = 0, dLng = 0) => ({ lat: area.lat + dLat, lng: area.lng + dLng });

const MON_TO_SAT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const sessions = (days, list) => days.flatMap((day) => list.map(([open, close]) => ({ day, open, close })));
const MORNING_EVENING = sessions(MON_TO_SAT, [['10:00', '13:00'], ['17:00', '20:30']]);
const WITH_SUNDAY = [...MORNING_EVENING, ...sessions(['Sun'], [['10:00', '13:00']])];
const LAB_HOURS = sessions([...MON_TO_SAT, 'Sun'], [['07:00', '20:00']]);

const DOCTORS = [
  { name: 'Anjali Verma', specialty: 'General Physician', qualification: 'MBBS', fee: 200, gender: 'female', languages: ['Hindi', 'English'], area: AREAS.paharganj, at: near(AREAS.paharganj), clinic: 'Demo Family Clinic', timings: WITH_SUNDAY },
  { name: 'Rakesh Gupta', specialty: 'General Physician', qualification: 'MBBS', fee: 150, gender: 'male', languages: ['Hindi', 'Urdu'], area: AREAS.seelampur, at: near(AREAS.seelampur), clinic: 'Demo Health Point', timings: MORNING_EVENING },
  { name: 'Farah Khan', specialty: 'Pediatrician', qualification: 'MBBS, MD (Paediatrics)', fee: 300, gender: 'female', languages: ['Hindi', 'Urdu', 'English'], area: AREAS.laxmiNagar, at: near(AREAS.laxmiNagar), clinic: 'Demo Child Care Clinic', timings: MORNING_EVENING },
  { name: 'Suresh Yadav', specialty: 'Dermatologist', qualification: 'MBBS, MD (Dermatology)', fee: 350, gender: 'male', languages: ['Hindi', 'English'], area: AREAS.kotla, at: near(AREAS.kotla), clinic: 'Demo Skin Clinic', timings: MORNING_EVENING },
  { name: 'Meena Kumari', specialty: 'Gynecologist', qualification: 'MBBS, MS (Obstetrics & Gynaecology)', fee: 400, gender: 'female', languages: ['Hindi', 'Bhojpuri'], area: AREAS.govindpuri, at: near(AREAS.govindpuri), clinic: 'Demo Women’s Clinic', timings: MORNING_EVENING },
  { name: 'Imran Ali', specialty: 'ENT Specialist', qualification: 'MBBS, MS (ENT)', fee: 300, gender: 'male', languages: ['Hindi', 'Urdu'], area: AREAS.seelampur, at: near(AREAS.seelampur, 0.004, -0.003), clinic: 'Demo ENT Clinic', timings: MORNING_EVENING },
  { name: 'Pooja Singh', specialty: 'Dentist', qualification: 'BDS', fee: 250, gender: 'female', languages: ['Hindi', 'English', 'Punjabi'], area: AREAS.laxmiNagar, at: near(AREAS.laxmiNagar, -0.004, 0.003), clinic: 'Demo Dental Care', timings: WITH_SUNDAY },
  { name: 'Vikas Sharma', specialty: 'General Physician', qualification: 'MBBS', fee: 100, gender: 'male', languages: ['Hindi'], area: AREAS.sangamVihar, at: near(AREAS.sangamVihar), clinic: 'Demo Sehat Clinic', timings: WITH_SUNDAY },
  { name: 'Neha Joshi', specialty: 'Dermatologist', qualification: 'MBBS, DVD', fee: 400, gender: 'female', languages: ['Hindi', 'English'], area: AREAS.paharganj, at: near(AREAS.paharganj, -0.004, 0.004), clinic: 'Demo Skin & Hair Clinic', timings: MORNING_EVENING },
  { name: 'Arjun Mehta', specialty: 'Pediatrician', qualification: 'MBBS, DCH', fee: 250, gender: 'male', languages: ['Hindi', 'English', 'Gujarati'], area: AREAS.govindpuri, at: near(AREAS.govindpuri, 0.004, -0.004), clinic: 'Demo Bal Clinic', timings: MORNING_EVENING },
];

const LABS = [
  { name: 'Demo Path Lab', area: AREAS.paharganj, at: near(AREAS.paharganj, 0.003, 0.002), priceFactor: 1.0, reportHours: 12, homeCollection: true },
  { name: 'Demo Diagnostics', area: AREAS.seelampur, at: near(AREAS.seelampur, -0.003, 0.003), priceFactor: 0.85, reportHours: 24, homeCollection: true },
  { name: 'Demo Health Lab', area: AREAS.govindpuri, at: near(AREAS.govindpuri, -0.003, -0.002), priceFactor: 0.95, reportHours: 24, homeCollection: false },
  { name: 'Demo Care Lab', area: AREAS.laxmiNagar, at: near(AREAS.laxmiNagar, 0.003, 0.004), priceFactor: 1.15, reportHours: 6, homeCollection: true },
];

// Demo medical stores. The first one is behind the one-click "Medical store" demo.
// All three deliver to central New Delhi (the map's default spot), so a demo patient
// gets three sample prices to compare without moving the map.
const STORE_HOURS = sessions([...MON_TO_SAT, 'Sun'], [['08:00', '22:00']]);
const PHARMACIES = [
  { name: 'Demo Sehat Medical Store', area: AREAS.paharganj, at: near(AREAS.paharganj, -0.002, 0.002), radiusKm: 8 },
  { name: 'Demo Jan Aushadhi Point', area: AREAS.kotla, at: near(AREAS.kotla, 0.003, -0.002), radiusKm: 8 },
  { name: 'Demo Apna Chemist', area: AREAS.laxmiNagar, at: near(AREAS.laxmiNagar, -0.002, -0.003), radiusKm: 10 },
];
const pharmacyEmail = (n) => (n === 1 ? DEMO_LOGINS.pharmacy : `demo.pharmacy${n}@example.com`);
const pharmacyPhone = (n) => `90000006${String(n).padStart(2, '0')}`;

const pharmacyFields = (p, n) => ({
  isDemo: true,
  name: `${p.name}, ${p.area.name}`,
  address: `Demo address, ${p.area.name}, New Delhi`,
  location: point(p.at),
  timings: STORE_HOURS,
  deliveryRadiusKm: p.radiusKm,
  drugLicenceNumber: `DEMO-DL-${100 + n}`,
  pharmacistName: 'Demo Pharmacist (not a real person)',
  pharmacistRegistrationNumber: `DEMO-PH-${100 + n}`,
  pharmacyCouncil: 'Demo registration (not a real store)',
  documents: {
    drugLicence: placeholderDoc('drug-licence'),
    pharmacistCertificate: placeholderDoc('pharmacist-certificate'),
    addressProof: placeholderDoc('address-proof'),
  },
  photos: [sitePhoto('pharmacy', p.at)],
});

// Typical low-cost prices in rupees (matched to the catalog by name)
const BASE_PRICES = {
  'CBC (Complete Blood Count)': 250,
  'Hemoglobin (Hb)': 100,
  ESR: 100,
  'CRP (C-Reactive Protein)': 400,
  'Dengue NS1 Antigen': 600,
  'Malaria Antigen': 300,
  'Typhoid (Widal)': 200,
  'Platelet Count': 150,
  'Fasting Blood Sugar (FBS)': 60,
  'Post Prandial Blood Sugar (PPBS)': 60,
  'Random Blood Sugar (RBS)': 60,
  HbA1c: 450,
  TSH: 300,
  'Thyroid Profile (T3, T4, TSH)': 500,
  'Lipid Profile': 500,
  'LFT (Liver Function Test)': 600,
  'KFT (Kidney Function Test)': 600,
  'Uric Acid': 200,
  'Urine Routine': 120,
  'Vitamin D': 900,
  'Vitamin B12': 800,
};

// Placeholder files. Private documents point to nothing (there are no real documents);
// public photos use a drawing in client/public/demo that says "Demo photo".
const placeholderDoc = (name) => ({ publicId: `demo/${name}`, format: 'svg', isPrivate: true });
const sitePhoto = (kind, at) => ({ file: { publicId: `demo/${kind}-photo`, url: `/demo/${kind}.svg`, format: 'svg' }, latitude: at.lat, longitude: at.lng });
const point = (at) => ({ type: 'Point', coordinates: [at.lng, at.lat] }); // [longitude, latitude]!

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const upsert = { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true };

// Create or update a demo user. The password is random and never shown: demo accounts
// are entered only through the one-click demo login.
// New accounts always get one; existing accounts keep theirs unless --rotate-passwords is given.
const ROTATE_PASSWORDS = process.argv.includes('--rotate-passwords');
const upsertUser = async ({ email, phone, name, role }) => {
  const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
  const fields = { name, phone, role, isDemo: true, phoneVerified: true, emailVerified: true, preferredLanguage: 'en' };
  return User.findOneAndUpdate(
    { email },
    ROTATE_PASSWORDS ? { $set: { ...fields, passwordHash } } : { $set: fields, $setOnInsert: { passwordHash } },
    upsert
  );
};

const seed = async () => {
  const now = new Date();

  for (const [index, d] of DOCTORS.entries()) {
    const n = index + 1;
    const user = await upsertUser({ email: doctorEmail(n), phone: doctorPhone(n), name: `${d.name} (Demo)`, role: 'doctor' });
    const profile = await DoctorProfile.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          isDemo: true,
          registrationNumber: `DEMO-${1000 + n}`,
          stateCouncil: 'Delhi Medical Council',
          qualification: d.qualification,
          specialty: d.specialty,
          fee: d.fee,
          languages: d.languages,
          gender: d.gender,
          timings: d.timings,
          aadhaarLast4: '0000',
          documents: { maskedAadhaar: placeholderDoc('masked-aadhaar'), selfie: placeholderDoc('selfie') },
          verificationStatus: 'verified',
          verifiedAt: now,
          reVerifyBy: new Date(now.getTime() + ONE_YEAR_MS),
        },
      },
      upsert
    );
    await Clinic.findOneAndUpdate(
      { doctor: profile._id },
      {
        $set: {
          name: `${d.clinic}, ${d.area.name}`,
          address: `Demo address, ${d.area.name}, New Delhi`,
          location: point(d.at),
          photos: [sitePhoto('clinic', d.at)],
          addressProof: placeholderDoc('address-proof'),
        },
      },
      upsert
    );
  }
  console.log(`Demo doctors: ${DOCTORS.length} (login: ${DEMO_DOCTOR_LOGIN})`);

  const tests = await TestCatalog.find({ name: { $in: Object.keys(BASE_PRICES) } }).lean();
  if (!tests.length) console.log('No tests in the catalog. Run `npm run seed-tests` first for lab prices.');

  for (const [index, l] of LABS.entries()) {
    const n = index + 1;
    const user = await upsertUser({ email: labEmail(n), phone: labPhone(n), name: `${l.name} (Demo)`, role: 'lab' });
    const lab = await Lab.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          isDemo: true,
          name: `${l.name}, ${l.area.name}`,
          address: `Demo address, ${l.area.name}, New Delhi`,
          location: point(l.at),
          timings: LAB_HOURS,
          registrationNumber: `DEMO-LAB-${100 + n}`,
          registeredWith: 'Demo registration (not a real lab)',
          nablAccredited: false,
          documents: { registrationCertificate: placeholderDoc('registration'), addressProof: placeholderDoc('address-proof') },
          photos: [sitePhoto('lab', l.at)],
          verificationStatus: 'verified',
          submittedAt: now,
          verifiedAt: now,
          reVerifyBy: new Date(now.getTime() + ONE_YEAR_MS),
        },
      },
      upsert
    );
    // Prices rounded to the nearest 10 rupees, different for each lab so "cheapest" means something
    await LabTestPrice.bulkWrite(
      tests.map((test) => ({
        updateOne: {
          filter: { lab: lab._id, test: test._id },
          update: {
            $set: {
              price: Math.round((BASE_PRICES[test.name] * l.priceFactor) / 10) * 10,
              reportTimeHours: l.reportHours,
              homeCollection: l.homeCollection,
            },
          },
          upsert: true,
        },
      }))
    );
  }
  console.log(`Demo labs: ${LABS.length} with ${tests.length} test prices each (login: ${DEMO_LAB_LOGIN})`);

  for (const [index, p] of PHARMACIES.entries()) {
    const n = index + 1;
    const user = await upsertUser({ email: pharmacyEmail(n), phone: pharmacyPhone(n), name: `${p.name} (Demo)`, role: 'pharmacy' });
    await Pharmacy.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          ...pharmacyFields(p, n),
          verificationStatus: 'verified',
          submittedAt: now,
          verifiedAt: now,
          reVerifyBy: new Date(now.getTime() + ONE_YEAR_MS),
        },
      },
      upsert
    );
  }
  console.log(`Demo medical stores: ${PHARMACIES.length} (login: ${DEMO_LOGINS.pharmacy})`);

  // People and applications for the one-click demos (src/services/demo.js)
  await upsertUser({ email: DEMO_SAMPLE_PATIENT, phone: '9000000301', name: 'Sunita (Demo patient)', role: 'patient' });
  await upsertUser({ email: DEMO_LOGINS.admin, phone: '9000000401', name: 'Demo Admin', role: 'admin' });

  // A doctor application waiting for the demo admin
  const applicant = await upsertUser({ email: DEMO_APPLICANTS.doctor, phone: '9000000501', name: 'Kavita Rao (Demo applicant)', role: 'doctor' });
  const applicantProfile = await DoctorProfile.findOneAndUpdate(
    { user: applicant._id },
    {
      $set: {
        isDemo: true,
        registrationNumber: 'DEMO-2001',
        stateCouncil: 'Delhi Medical Council',
        qualification: 'MBBS',
        specialty: 'General Physician',
        fee: 200,
        languages: ['Hindi', 'English'],
        gender: 'female',
        timings: MORNING_EVENING,
        aadhaarLast4: '0000',
        documents: { maskedAadhaar: placeholderDoc('masked-aadhaar'), selfie: placeholderDoc('selfie') },
        verificationStatus: 'pending',
        submittedAt: now,
      },
      $unset: { verifiedAt: 1, reVerifyBy: 1, rejectionReason: 1, suspensionReason: 1 },
    },
    upsert
  );
  const applicantAt = near(AREAS.kotla, 0.003, 0.003);
  await Clinic.findOneAndUpdate(
    { doctor: applicantProfile._id },
    {
      $set: {
        name: `Demo Applicant Clinic, ${AREAS.kotla.name}`,
        address: `Demo address, ${AREAS.kotla.name}, New Delhi`,
        location: point(applicantAt),
        photos: [sitePhoto('clinic', applicantAt)],
        addressProof: placeholderDoc('address-proof'),
      },
    },
    upsert
  );

  // A lab application waiting for the demo admin
  const labApplicant = await upsertUser({ email: DEMO_APPLICANTS.lab, phone: '9000000502', name: 'Demo Applicant Lab (Demo)', role: 'lab' });
  const labApplicantAt = near(AREAS.sangamVihar, 0.003, -0.003);
  await Lab.findOneAndUpdate(
    { user: labApplicant._id },
    {
      $set: {
        isDemo: true,
        name: `Demo Applicant Lab, ${AREAS.sangamVihar.name}`,
        address: `Demo address, ${AREAS.sangamVihar.name}, New Delhi`,
        location: point(labApplicantAt),
        timings: LAB_HOURS,
        registrationNumber: 'DEMO-LAB-201',
        registeredWith: 'Demo registration (not a real lab)',
        nablAccredited: false,
        documents: { registrationCertificate: placeholderDoc('registration'), addressProof: placeholderDoc('address-proof') },
        photos: [sitePhoto('lab', labApplicantAt)],
        verificationStatus: 'pending',
        submittedAt: now,
      },
      $unset: { verifiedAt: 1, reVerifyBy: 1, rejectionReason: 1, suspensionReason: 1 },
    },
    upsert
  );
  // A medical store application waiting for the demo admin
  const storeApplicant = await upsertUser({ email: DEMO_APPLICANTS.pharmacy, phone: '9000000503', name: 'Demo Applicant Store (Demo)', role: 'pharmacy' });
  await Pharmacy.findOneAndUpdate(
    { user: storeApplicant._id },
    {
      $set: {
        ...pharmacyFields({ name: 'Demo Applicant Medical Store', area: AREAS.govindpuri, at: near(AREAS.govindpuri, 0.002, 0.003), radiusKm: 3 }, 201),
        verificationStatus: 'pending',
        submittedAt: now,
      },
      $unset: { verifiedAt: 1, reVerifyBy: 1, rejectionReason: 1, suspensionReason: 1 },
    },
    upsert
  );
  console.log('Demo admin, sample patient and 3 pending demo applications ready');
};

// Deletes every demo provider and everything linked to them
const remove = async () => {
  const profiles = await DoctorProfile.find({ isDemo: true }).select('_id user').lean();
  const labs = await Lab.find({ isDemo: true }).select('_id user').lean();
  const profileIds = profiles.map((p) => p._id);
  const labIds = labs.map((l) => l._id);
  const userIds = await User.distinct('_id', { isDemo: true }); // providers, demo patients, demo admin
  const stores = await Pharmacy.find({ isDemo: true }).select('_id').lean();
  const storeIds = stores.map((s) => s._id);

  // Medicine orders of demo patients or with demo stores (their prescriptions too, if uploaded)
  const orders = await MedicineOrder.find({ $or: [{ patient: { $in: userIds } }, { 'quotes.pharmacy': { $in: storeIds } }] })
    .select('prescription prescriptionDeleted prescriptionIsSample')
    .lean();
  for (const order of orders) await deletePrescription(order);
  await MedicineOrder.deleteMany({ _id: { $in: orders.map((o) => o._id) } });
  await Pharmacy.deleteMany({ _id: { $in: storeIds } });

  const appointments = await Appointment.find({ $or: [{ doctor: { $in: profileIds } }, { lab: { $in: labIds } }] }).distinct('_id');
  await Complaint.deleteMany({ $or: [{ target: { $in: [...profileIds, ...labIds] } }, { appointment: { $in: appointments } }, { patient: { $in: userIds } }] });
  await Review.deleteMany({ $or: [{ doctor: { $in: profileIds } }, { patient: { $in: userIds } }] });
  await Appointment.deleteMany({ patient: { $in: userIds } });
  await Feedback.deleteMany({ user: { $in: userIds } });
  await Appointment.deleteMany({ _id: { $in: appointments } });
  await LabTestPrice.deleteMany({ lab: { $in: labIds } });
  await Clinic.deleteMany({ doctor: { $in: profileIds } });
  await DoctorProfile.deleteMany({ _id: { $in: profileIds } });
  await Lab.deleteMany({ _id: { $in: labIds } });
  await Otp.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
  // Audit log entries are never deleted (append-only), even for demo providers
  console.log(
    `Removed ${profiles.length} demo doctors, ${labs.length} demo labs, ${stores.length} demo medical stores, ${appointments.length} bookings and ${orders.length} medicine orders with them.`
  );
};

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in server/.env');
  await mongoose.connect(process.env.MONGO_URI);
  try {
    if (process.argv.includes('--remove')) await remove();
    else await seed();
  } finally {
    await mongoose.disconnect();
  }
};

// Run only when called directly (not when imported)
if (process.argv[1]?.endsWith('seedDemo.js')) {
  run().catch((error) => {
    console.error('Demo seeding failed:', error.message);
    process.exit(1);
  });
}
