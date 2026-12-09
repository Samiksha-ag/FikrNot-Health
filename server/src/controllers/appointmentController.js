import { Appointment, DoctorProfile, Clinic, Lab, LabTestPrice, Review, Complaint } from '../models/index.js';
import { isReviewable } from '../utils/rating.js';
import { todayIST, toDate, toDateString } from '../utils/date.js';
import { httpError, RED_FLAG_RESPONSE, checkBookingTime, checkPatientLimits } from '../utils/booking.js';
import { demoPatientScope } from '../services/demo.js';

// Demo and real data never mix: a demo patient books only demo providers, and a real patient
// never books a demo provider (whose public demo login would then see the patient's details).
const checkDemoMatch = (patient, provider, kind) => {
  if (Boolean(patient.isDemo) === Boolean(provider.isDemo)) return;
  throw patient.isDemo
    ? httpError(403, `Demo accounts can only book demo ${kind}s`, { code: 'DEMO_ONLY' })
    : httpError(403, `This is a demo ${kind}, not a real one. Use "Try demo" on the login page to test booking.`, { code: 'DEMO_PROVIDER' });
};

// Fields every view of an appointment shares
const baseView = (a) => ({
  id: a._id,
  type: a.type,
  date: toDateString(a.date),
  slot: a.slot,
  status: a.status,
  symptomsNote: a.symptomsNote,
  cancelReason: a.cancelReason,
  cancelledBy: a.cancelledBy,
  createdAt: a.createdAt,
});

// One appointment (doctor visit or lab booking) as the patient sees it
const patientView = (a) => ({
  ...baseView(a),
  referredToHospital: a.referredToHospital,
  doctorNote: a.doctorNote,
  doctor: a.doctor && {
    id: a.doctor._id,
    name: a.doctor.user?.name,
    specialty: a.doctor.specialty,
    fee: a.doctor.fee,
  },
  clinic: a.clinic && { name: a.clinic.name, address: a.clinic.address },
  lab: a.lab && { id: a.lab._id, name: a.lab.name, address: a.lab.address },
  test: a.test && { id: a.test._id, name: a.test.name },
  price: a.price,
  homeCollection: a.homeCollection,
  collectionAddress: a.collectionAddress,
  // Rating and complaint state, for the 'Rate this visit' and 'Report a problem' buttons
  review: a.review ? { overall: a.review.overall } : null,
  canReview: !a.review && isReviewable(a),
  complaint: a.complaint ? { status: a.complaint.status } : null,
});

// The patient's phone number (and home address) are shared only after the visit is accepted
const patientContact = (a) =>
  a.patient && {
    name: a.patient.name,
    phone: a.status === 'accepted' ? a.patient.phone : undefined,
  };

// One appointment as the doctor sees it
const doctorView = (a) => ({
  ...baseView(a),
  referredToHospital: a.referredToHospital,
  doctorNote: a.doctorNote,
  patient: patientContact(a),
});

// One booking as the lab sees it
const labView = (a) => ({
  ...baseView(a),
  test: a.test && { id: a.test._id, name: a.test.name },
  price: a.price,
  homeCollection: a.homeCollection,
  collectionAddress: a.status === 'accepted' ? a.collectionAddress : undefined,
  patient: patientContact(a),
});

// Attach clinic name/address to doctor visits (one query, not one per appointment)
const withClinics = async (appointments) => {
  const doctorIds = [...new Set(appointments.filter((a) => a.doctor).map((a) => String(a.doctor._id || a.doctor)))];
  if (!doctorIds.length) return appointments;
  const clinics = await Clinic.find({ doctor: { $in: doctorIds } }).select('doctor name address').lean();
  const byDoctor = new Map(clinics.map((c) => [String(c.doctor), c]));
  return appointments.map((a) => (a.doctor ? { ...a, clinic: byDoctor.get(String(a.doctor._id || a.doctor)) } : a));
};

// POST /api/appointments   (patient with a verified mobile number) - visit a doctor
export const createAppointment = async (req, res) => {
  const { doctorId, date, slot, symptomsNote, redFlags } = req.body;
  if (redFlags.length) return res.status(422).json(RED_FLAG_RESPONSE);

  const doctor = await DoctorProfile.findOne({ _id: doctorId, verificationStatus: 'verified' }).lean();
  if (!doctor) throw httpError(404, 'This doctor is not available for booking');
  checkDemoMatch(req.user, doctor, 'doctor');

  checkBookingTime(doctor.timings, date, slot);
  await checkPatientLimits({
    patientId: req.user._id,
    type: 'doctor',
    date,
    sameDay: { doctor: doctor._id },
    duplicateMessage: 'You already have a visit with this doctor on this day',
  });

  const appointment = await Appointment.create({
    patient: req.user._id,
    type: 'doctor',
    doctor: doctor._id,
    date: toDate(date),
    slot,
    symptomsNote: symptomsNote || undefined,
    redFlagChecked: true, // the request passed the danger-sign check above
  });

  res.status(201).json({ appointment: { id: appointment._id, status: appointment.status } });
};

// POST /api/appointments/lab   (patient with a verified mobile number) - book a lab test
export const createLabBooking = async (req, res) => {
  const { labId, testId, date, slot, symptomsNote, homeCollection, collectionAddress, redFlags } = req.body;
  if (redFlags.length) return res.status(422).json(RED_FLAG_RESPONSE);

  const lab = await Lab.findOne({ _id: labId, verificationStatus: 'verified' }).select('timings isDemo').lean();
  if (!lab) throw httpError(404, 'This lab is not available for booking');
  checkDemoMatch(req.user, lab, 'lab');

  // The lab must offer this test; the price is copied into the booking
  const price = await LabTestPrice.findOne({ lab: lab._id, test: testId }).lean();
  if (!price) throw httpError(404, 'This lab does not offer this test');
  if (homeCollection && !price.homeCollection) throw httpError(400, 'This lab does not offer home collection for this test');

  checkBookingTime(lab.timings, date, slot);
  await checkPatientLimits({
    patientId: req.user._id,
    type: 'lab',
    date,
    sameDay: { lab: lab._id, test: price.test },
    duplicateMessage: 'You already booked this test at this lab on this day',
  });

  const appointment = await Appointment.create({
    patient: req.user._id,
    type: 'lab',
    lab: lab._id,
    test: price.test,
    price: price.price,
    homeCollection: Boolean(homeCollection),
    collectionAddress: homeCollection ? collectionAddress : undefined,
    date: toDate(date),
    slot,
    symptomsNote: symptomsNote || undefined,
    redFlagChecked: true,
  });

  res.status(201).json({ appointment: { id: appointment._id, status: appointment.status } });
};

// GET /api/appointments/mine   (patient) - doctor visits and lab bookings together
export const getMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user._id })
    .sort({ date: -1, createdAt: -1 })
    .limit(100)
    .populate({ path: 'doctor', select: 'user specialty fee', populate: { path: 'user', select: 'name' } })
    .populate('lab', 'name address')
    .populate('test', 'name')
    .lean();
  const ids = appointments.map((a) => a._id);
  const [withClinic, reviews, complaints] = await Promise.all([
    withClinics(appointments),
    Review.find({ appointment: { $in: ids } }).select('appointment overall').lean(),
    Complaint.find({ appointment: { $in: ids } }).sort({ createdAt: 1 }).select('appointment status').lean(), // latest wins below
  ]);
  const reviewBy = new Map(reviews.map((r) => [String(r.appointment), r]));
  const complaintBy = new Map(complaints.map((c) => [String(c.appointment), c]));
  res.json({
    appointments: withClinic.map((a) =>
      patientView({ ...a, review: reviewBy.get(String(a._id)), complaint: complaintBy.get(String(a._id)) })
    ),
  });
};

// GET /api/appointments/doctor   (doctor)
export const getDoctorAppointments = async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id }).select('_id verificationStatus').lean();
  if (!profile) return res.json({ appointments: [], verificationStatus: null });

  const appointments = await Appointment.find({ doctor: profile._id, ...(await demoPatientScope(req.user)) })
    .sort({ date: 1, createdAt: 1 })
    .limit(200)
    .populate('patient', 'name phone')
    .lean();
  res.json({ appointments: appointments.map(doctorView), verificationStatus: profile.verificationStatus });
};

// GET /api/appointments/lab   (lab)
export const getLabBookings = async (req, res) => {
  const lab = await Lab.findOne({ user: req.user._id }).select('_id verificationStatus').lean();
  if (!lab) return res.json({ appointments: [], verificationStatus: null });

  const appointments = await Appointment.find({ lab: lab._id, ...(await demoPatientScope(req.user)) })
    .sort({ date: 1, createdAt: 1 })
    .limit(200)
    .populate('patient', 'name phone')
    .populate('test', 'name')
    .lean();
  res.json({ appointments: appointments.map(labView), verificationStatus: lab.verificationStatus });
};

// What each role may do, and from which status
const ACTIONS = {
  doctor: {
    accept: { from: ['requested'] },
    cancel: { from: ['requested', 'accepted'] },
    complete: { from: ['accepted'] },
    refer: { from: ['requested', 'accepted'] }, // "go to a hospital" - one click
  },
  lab: {
    accept: { from: ['requested'] },
    cancel: { from: ['requested', 'accepted'] },
    complete: { from: ['accepted'] }, // sample collected / test done
  },
  patient: {
    cancel: { from: ['requested', 'accepted'] },
  },
};

// Which appointments belong to the logged-in user
const ownerFilter = async (user) => {
  if (user.role === 'doctor') {
    const profile = await DoctorProfile.findOne({ user: user._id }).select('_id').lean();
    if (!profile) throw httpError(404, 'Appointment not found');
    return { doctor: profile._id, ...(await demoPatientScope(user)) };
  }
  if (user.role === 'lab') {
    const lab = await Lab.findOne({ user: user._id }).select('_id').lean();
    if (!lab) throw httpError(404, 'Appointment not found');
    return { lab: lab._id, ...(await demoPatientScope(user)) };
  }
  return { patient: user._id };
};

// PATCH /api/appointments/:id   body: { action, reason }
export const updateAppointment = async (req, res) => {
  const { action, reason } = req.body;
  const role = req.user.role;
  const rule = ACTIONS[role]?.[action];
  if (!rule) throw httpError(403, 'You cannot do this');

  const owner = { _id: req.params.id, ...(await ownerFilter(req.user)) };

  const update = {};
  if (action === 'accept') update.status = 'accepted';
  if (action === 'complete') update.status = 'completed';
  if (action === 'cancel') Object.assign(update, { status: 'cancelled', cancelledBy: role, cancelReason: reason });
  if (action === 'refer') Object.assign(update, { status: 'completed', referredToHospital: true, doctorNote: reason });

  const extra = {};
  // A visit can only be marked done on or after its date
  if (action === 'complete') extra.date = { $lte: toDate(todayIST()) };

  // Only change it if it is still in an allowed status (safe if two clicks happen at once)
  const updated = await Appointment.findOneAndUpdate(
    { ...owner, ...extra, status: { $in: rule.from } },
    { $set: update },
    { new: true, runValidators: true }
  );

  if (!updated) {
    const current = await Appointment.findOne(owner).select('status date').lean();
    if (!current) throw httpError(404, 'Appointment not found');
    if (action === 'complete' && rule.from.includes(current.status)) {
      throw httpError(409, 'You can mark it as done only on or after its date');
    }
    throw httpError(409, `This booking is already ${current.status}`);
  }

  res.json({ appointment: { id: updated._id, status: updated.status, referredToHospital: updated.referredToHospital } });
};
