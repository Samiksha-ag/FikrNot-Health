// One-click demo accounts ("Try demo" buttons on the login page).
//
// Rules that keep demo and real data apart:
// - Demo accounts only see and change demo data (demo admin: demo applications only).
// - A demo patient can book only demo providers; a real patient cannot book a demo provider.
//   So a stranger using the public demo doctor login never sees a real patient's details.
// - Every "Try demo patient" click makes a NEW temporary patient (no shared inbox of
//   bookings between evaluators). It is deleted with everything it made after 24 hours.
// - Doctor, lab, medical store and admin demos always have something to do: a booking to accept,
//   a medicine request to price, and a pending application to review. Topped up at login.
// - Demo medicine orders never carry a real prescription: the shared demo store account is
//   public, so a demo patient's order always uses one sample prescription drawing instead.
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { User, DoctorProfile, Lab, LabTestPrice, Appointment, Review, Complaint, Feedback, Otp, MedicineOrder, Pharmacy } from '../models/index.js';
import { deletePrescription } from './medicineOrders.js';
import { refreshDoctorRating } from '../utils/rating.js';
import { todayIST, addDays, toDate, weekdayOf } from '../utils/date.js';

// Fixed demo logins (example.com never receives real email). Made by scripts/seedDemo.js.
export const DEMO_LOGINS = {
  doctor: 'demo.doctor@example.com',
  lab: 'demo.lab@example.com',
  pharmacy: 'demo.pharmacy@example.com',
  admin: 'demo.admin@example.com',
};
// No-login demo patient whose sample bookings give the doctor and lab demos something to accept
export const DEMO_SAMPLE_PATIENT = 'demo.patient@example.com';
// Demo applications that the demo admin can approve or reject
export const DEMO_APPLICANTS = {
  doctor: 'demo.applicant.doctor@example.com',
  lab: 'demo.applicant.lab@example.com',
  pharmacy: 'demo.applicant.pharmacy@example.com',
};
export const DEMO_ROLES = ['patient', 'doctor', 'lab', 'pharmacy', 'admin'];

// The one prescription every demo medicine order uses: a public drawing in client/public/demo
// that says SAMPLE. It is never uploaded or deleted.
export const SAMPLE_PRESCRIPTION = { publicId: 'demo/sample-prescription', url: '/demo/prescription.svg', format: 'svg', isPrivate: false };

const DEMO_PATIENT_HOURS = 24;

// Switched on with DEMO_LOGIN=on in server/.env (read lazily: dotenv loads after imports)
export const demoLoginEnabled = () => process.env.DEMO_LOGIN === 'on';

// ---------- Scoping helpers used by controllers ----------

export const demoUserIds = () => User.distinct('_id', { isDemo: true });

// For doctor/lab/admin queries: a demo account only sees demo records
export const demoScope = (user) => (user?.isDemo ? { isDemo: true } : {});

// For things linked to a patient (bookings, complaints, feedback): a demo account only sees demo patients
export const demoPatientScope = async (user, field = 'patient') =>
  user?.isDemo ? { [field]: { $in: await demoUserIds() } } : {};

// ---------- Temporary demo patients ----------

const randomPasswordHash = () => bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);

// First clinic session on a given date, e.g. "10:00-13:00" (null if closed that day)
const sessionOn = (timings, date) => {
  const t = timings.find((row) => row.day === weekdayOf(date));
  return t ? `${t.open}-${t.close}` : null;
};

// Today, or the next day (within a week) that the provider is open
const nextOpenDay = (timings, from = todayIST()) => {
  for (let i = 0; i < 7; i += 1) {
    const date = addDays(from, i);
    const slot = sessionOn(timings, date);
    if (slot) return { date, slot };
  }
  return null;
};

// Deletes expired demo patients and everything they created
export const cleanupExpiredDemoPatients = async () => {
  const ids = await User.distinct('_id', { isDemo: true, demoExpiresAt: { $lt: new Date() } });
  if (!ids.length) return 0;

  const reviewedDoctors = await Review.distinct('doctor', { patient: { $in: ids } });
  // Their prescription photos first (private files on Cloudinary), then the orders
  const orders = await MedicineOrder.find({ patient: { $in: ids } }).select('prescription prescriptionDeleted prescriptionIsSample').lean();
  for (const order of orders) await deletePrescription(order);
  await Promise.all([
    Review.deleteMany({ patient: { $in: ids } }),
    Complaint.deleteMany({ patient: { $in: ids } }),
    Appointment.deleteMany({ patient: { $in: ids } }),
    MedicineOrder.deleteMany({ patient: { $in: ids } }),
    Feedback.deleteMany({ user: { $in: ids } }),
    Otp.deleteMany({ user: { $in: ids } }),
  ]);
  await User.deleteMany({ _id: { $in: ids } });
  await Promise.all(reviewedDoctors.map((doctorId) => refreshDoctorRating(doctorId)));
  return ids.length;
};

// A fresh demo patient with one finished visit (so rating and complaints can be tried at once)
export const createDemoPatient = async () => {
  const passwordHash = await randomPasswordHash(); // nobody knows it: one-click login only
  let user;
  for (let attempt = 0; attempt < 5 && !user; attempt += 1) {
    const digits = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    // 900009xxxx: a reserved demo range, never sent a real SMS (SMS_PROVIDER=demo)
    const phone = `900009${digits}`;
    if (await User.exists({ phone })) continue;
    user = await User.create({
      name: `Demo Patient ${digits}`,
      phone,
      passwordHash,
      role: 'patient',
      phoneVerified: true,
      isDemo: true,
      demoExpiresAt: new Date(Date.now() + DEMO_PATIENT_HOURS * 60 * 60 * 1000),
    });
  }
  if (!user) throw Object.assign(new Error('Could not start a demo right now. Please try again.'), { status: 503 });

  // Yesterday's completed visit with the main demo doctor
  const doctorUser = await User.findOne({ email: DEMO_LOGINS.doctor, isDemo: true }).select('_id').lean();
  const doctor = doctorUser && (await DoctorProfile.findOne({ user: doctorUser._id, isDemo: true }).select('timings').lean());
  if (doctor) {
    const yesterday = addDays(todayIST(), -1);
    const slot = sessionOn(doctor.timings, yesterday) || `${doctor.timings[0].open}-${doctor.timings[0].close}`;
    await Appointment.create({
      patient: user._id,
      type: 'doctor',
      doctor: doctor._id,
      date: toDate(yesterday),
      slot,
      symptomsNote: 'Demo: fever and body ache for 2 days',
      status: 'completed',
      redFlagChecked: true,
    });
  }
  return user;
};

// ---------- Keep the provider and admin demos interesting ----------

const samplePatient = () => User.findOne({ email: DEMO_SAMPLE_PATIENT, isDemo: true }).select('_id').lean();

// The demo doctor always has at least one new request to accept (and then complete today)
export const prepareDemoDoctor = async (user) => {
  const [doctor, patient] = await Promise.all([
    DoctorProfile.findOne({ user: user._id, isDemo: true }).select('timings').lean(),
    samplePatient(),
  ]);
  if (!doctor || !patient) return;
  const waiting = await Appointment.exists({ doctor: doctor._id, status: 'requested', patient: { $in: await demoUserIds() } });
  if (waiting) return;
  const open = nextOpenDay(doctor.timings);
  if (!open) return;
  await Appointment.create({
    patient: patient._id,
    type: 'doctor',
    doctor: doctor._id,
    date: toDate(open.date),
    slot: open.slot,
    symptomsNote: 'Demo: cough and cold for 3 days',
    redFlagChecked: true,
  });
};

// The demo lab always has at least one new test booking to accept
export const prepareDemoLab = async (user) => {
  const [lab, patient] = await Promise.all([
    Lab.findOne({ user: user._id, isDemo: true }).select('timings').lean(),
    samplePatient(),
  ]);
  if (!lab || !patient) return;
  const waiting = await Appointment.exists({ lab: lab._id, status: 'requested', patient: { $in: await demoUserIds() } });
  if (waiting) return;
  const price = await LabTestPrice.findOne({ lab: lab._id }).lean();
  const open = nextOpenDay(lab.timings);
  if (!price || !open) return;
  await Appointment.create({
    patient: patient._id,
    type: 'lab',
    lab: lab._id,
    test: price.test,
    price: price.price,
    date: toDate(open.date),
    slot: open.slot,
    redFlagChecked: true,
  });
};

// ---------- Medicine orders ----------

// Demo stores answer a demo patient's request at once with sample prices, so comparing
// prices and choosing a store can be tried without waiting for a person.
// The third store is cheapest but is missing a medicine, which shows why "Best price"
// prefers stores that have everything.
const DEMO_QUOTE_STYLES = [
  { factor: 1, deliveryCharge: 20, deliveryMinutes: 60, allAvailable: true, note: 'Demo: sample price' },
  { factor: 0.9, deliveryCharge: 30, deliveryMinutes: 120, allAvailable: true, note: 'Demo: sample price' },
  { factor: 0.8, deliveryCharge: 0, deliveryMinutes: 240, allAvailable: false, note: 'Demo: one medicine is not in stock' },
];

export const autoQuoteDemoOrder = async (orderId) => {
  const order = await MedicineOrder.findById(orderId).select('quotes').lean();
  if (!order) return;
  const base = 150 + crypto.randomInt(0, 30) * 10; // Rs 150 to Rs 440
  const now = new Date();
  const set = {};
  order.quotes.forEach((quote, index) => {
    const { factor, ...style } = DEMO_QUOTE_STYLES[index % DEMO_QUOTE_STYLES.length];
    set[`quotes.${index}`] = {
      ...quote,
      ...style,
      status: 'quoted',
      medicinesTotal: Math.round((base * factor) / 10) * 10,
      pharmacistChecked: true,
      respondedAt: now,
    };
  });
  await MedicineOrder.updateOne({ _id: orderId, status: 'requested' }, { $set: set });
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// The demo medical store always has a new request to price and an order to deliver
export const prepareDemoPharmacy = async (user) => {
  const [store, patient] = await Promise.all([
    Pharmacy.findOne({ user: user._id, isDemo: true }).select('location').lean(),
    samplePatient(),
  ]);
  if (!store || !patient) return;

  // Old sample orders are cleared, so the store's list stays short
  await MedicineOrder.deleteMany({ patient: patient._id, createdAt: { $lt: new Date(Date.now() - WEEK_MS) } });

  const [lng, lat] = store.location.coordinates;
  const sample = {
    patient: patient._id,
    prescription: SAMPLE_PRESCRIPTION,
    prescriptionIsSample: true,
    deliveryAddress: 'Demo address, Paharganj, New Delhi',
    location: { type: 'Point', coordinates: [lng + 0.004, lat + 0.003] }, // [lng, lat], about 0.5 km away
    redFlagChecked: true,
  };
  const now = new Date();

  const hasNew = await MedicineOrder.exists({ status: 'requested', quotes: { $elemMatch: { pharmacy: store._id, status: 'waiting' } } });
  if (!hasNew) {
    await MedicineOrder.create({ ...sample, note: 'Demo: please call before coming', quotes: [{ pharmacy: store._id, distanceKm: 0.5 }] });
  }

  const hasActive = await MedicineOrder.exists({ chosenPharmacy: store._id, status: { $in: ['confirmed', 'packed', 'out_for_delivery'] } });
  if (!hasActive) {
    await MedicineOrder.create({
      ...sample,
      status: 'confirmed',
      chosenPharmacy: store._id,
      confirmedAt: now,
      quotes: [
        {
          pharmacy: store._id,
          distanceKm: 0.5,
          status: 'quoted',
          medicinesTotal: 320,
          deliveryCharge: 20,
          deliveryMinutes: 60,
          allAvailable: true,
          pharmacistChecked: true,
          respondedAt: now,
        },
      ],
    });
  }
};

// The demo admin always has a doctor, a lab and a medical store application waiting for review
export const prepareDemoAdmin = async () => {
  const reopen = { verificationStatus: 'pending', submittedAt: new Date() };
  const clear = { rejectionReason: 1, suspensionReason: 1, verifiedAt: 1, reVerifyBy: 1 };
  const applicants = await User.find({ email: { $in: Object.values(DEMO_APPLICANTS) }, isDemo: true }).select('_id role').lean();

  for (const applicant of applicants) {
    const Model = { doctor: DoctorProfile, lab: Lab, pharmacy: Pharmacy }[applicant.role];
    if (!Model) continue;
    if (await Model.exists({ isDemo: true, verificationStatus: 'pending' })) continue;
    await Model.updateOne({ user: applicant._id, isDemo: true }, { $set: reopen, $unset: clear });
  }
};
