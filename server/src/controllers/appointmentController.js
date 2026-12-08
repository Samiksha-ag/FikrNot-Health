import { Appointment, DoctorProfile, Clinic } from '../models/index.js';
import { BOOKING_DAYS_AHEAD, MAX_ACTIVE_BOOKINGS } from '../constants.js';
import { todayIST, nowTimeIST, toDate, toDateString, addDays, weekdayOf } from '../utils/date.js';

const ACTIVE = ['requested', 'accepted'];

const httpError = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });

// One appointment as the patient sees it
const patientView = (a) => ({
  id: a._id,
  date: toDateString(a.date),
  slot: a.slot,
  status: a.status,
  symptomsNote: a.symptomsNote,
  cancelReason: a.cancelReason,
  cancelledBy: a.cancelledBy,
  referredToHospital: a.referredToHospital,
  doctorNote: a.doctorNote,
  createdAt: a.createdAt,
  doctor: a.doctor && {
    id: a.doctor._id,
    name: a.doctor.user?.name,
    specialty: a.doctor.specialty,
    fee: a.doctor.fee,
  },
  clinic: a.clinic && { name: a.clinic.name, address: a.clinic.address },
});

// One appointment as the doctor sees it.
// The patient's phone number is shared only after the doctor accepts the visit.
const doctorView = (a) => ({
  id: a._id,
  date: toDateString(a.date),
  slot: a.slot,
  status: a.status,
  symptomsNote: a.symptomsNote,
  cancelReason: a.cancelReason,
  cancelledBy: a.cancelledBy,
  referredToHospital: a.referredToHospital,
  doctorNote: a.doctorNote,
  createdAt: a.createdAt,
  patient: a.patient && {
    name: a.patient.name,
    phone: a.status === 'accepted' ? a.patient.phone : undefined,
  },
});

// Attach clinic name/address to a list of appointments (one query, not one per appointment)
const withClinics = async (appointments) => {
  const doctorIds = [...new Set(appointments.map((a) => String(a.doctor?._id || a.doctor)))];
  const clinics = await Clinic.find({ doctor: { $in: doctorIds } }).select('doctor name address').lean();
  const byDoctor = new Map(clinics.map((c) => [String(c.doctor), c]));
  return appointments.map((a) => ({ ...a, clinic: byDoctor.get(String(a.doctor?._id || a.doctor)) }));
};

// POST /api/appointments   (patient with a verified mobile number)
export const createAppointment = async (req, res) => {
  const { doctorId, date, slot, symptomsNote, redFlags } = req.body;

  // Safety first: any danger sign means "go to a hospital", never a clinic booking
  if (redFlags.length) {
    return res.status(422).json({
      code: 'RED_FLAG',
      message: 'This may be an emergency. Please call 108 or go to the nearest hospital now.',
    });
  }

  const doctor = await DoctorProfile.findOne({ _id: doctorId, verificationStatus: 'verified' }).lean();
  if (!doctor) throw httpError(404, 'This doctor is not available for booking');

  // Date must be today .. today + 13 days, on a day the clinic is open, in one of its sessions
  const today = todayIST();
  if (date < today || date > addDays(today, BOOKING_DAYS_AHEAD - 1)) {
    throw httpError(400, `Choose a date within the next ${BOOKING_DAYS_AHEAD} days`);
  }
  const day = weekdayOf(date);
  const session = doctor.timings.find((t) => t.day === day && `${t.open}-${t.close}` === slot);
  if (!session) throw httpError(400, 'The clinic is not open at this time. Please choose another time.');
  if (date === today && session.close <= nowTimeIST()) {
    throw httpError(400, 'This session is already over today. Please choose another time.');
  }

  // Limits that stop spam and fake bookings
  const activeFilter = { patient: req.user._id, status: { $in: ACTIVE }, date: { $gte: toDate(today) } };
  const [activeCount, sameDay] = await Promise.all([
    Appointment.countDocuments(activeFilter),
    Appointment.exists({ ...activeFilter, doctor: doctor._id, date: toDate(date) }),
  ]);
  if (sameDay) throw httpError(409, 'You already have a visit with this doctor on this day');
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    throw httpError(409, `You can have at most ${MAX_ACTIVE_BOOKINGS} upcoming visits. Cancel one to book another.`);
  }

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

// GET /api/appointments/mine   (patient)
export const getMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user._id, type: 'doctor' })
    .sort({ date: -1, createdAt: -1 })
    .limit(100)
    .populate({ path: 'doctor', select: 'user specialty fee', populate: { path: 'user', select: 'name' } })
    .lean();
  const withClinic = await withClinics(appointments);
  res.json({ appointments: withClinic.map(patientView) });
};

// GET /api/appointments/doctor   (doctor)
export const getDoctorAppointments = async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id }).select('_id verificationStatus').lean();
  if (!profile) return res.json({ appointments: [], verificationStatus: null });

  const appointments = await Appointment.find({ doctor: profile._id })
    .sort({ date: 1, createdAt: 1 })
    .limit(200)
    .populate('patient', 'name phone')
    .lean();
  res.json({ appointments: appointments.map(doctorView), verificationStatus: profile.verificationStatus });
};

// What each role may do, and from which status
const DOCTOR_ACTIONS = {
  accept: { from: ['requested'] },
  cancel: { from: ['requested', 'accepted'] },
  complete: { from: ['accepted'] },
  refer: { from: ['requested', 'accepted'] }, // "go to a hospital" - one click
};
const PATIENT_ACTIONS = {
  cancel: { from: ['requested', 'accepted'] },
};

// PATCH /api/appointments/:id   body: { action, reason }
export const updateAppointment = async (req, res) => {
  const { action, reason } = req.body;
  const isDoctor = req.user.role === 'doctor';
  const rule = (isDoctor ? DOCTOR_ACTIONS : PATIENT_ACTIONS)[action];
  if (!rule) throw httpError(403, 'You cannot do this');

  // Who owns this appointment?
  const owner = { _id: req.params.id };
  if (isDoctor) {
    const profile = await DoctorProfile.findOne({ user: req.user._id }).select('_id').lean();
    if (!profile) throw httpError(404, 'Appointment not found');
    owner.doctor = profile._id;
  } else {
    owner.patient = req.user._id;
  }

  const update = {};
  if (action === 'accept') update.status = 'accepted';
  if (action === 'complete') update.status = 'completed';
  if (action === 'cancel') {
    Object.assign(update, { status: 'cancelled', cancelledBy: isDoctor ? 'doctor' : 'patient', cancelReason: reason });
  }
  if (action === 'refer') {
    Object.assign(update, { status: 'completed', referredToHospital: true, doctorNote: reason });
  }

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
      throw httpError(409, 'You can mark a visit as done only on or after its date');
    }
    throw httpError(409, `This visit is already ${current.status}`);
  }

  res.json({ appointment: { id: updated._id, status: updated.status, referredToHospital: updated.referredToHospital } });
};
