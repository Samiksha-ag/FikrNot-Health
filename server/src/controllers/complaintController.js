import mongoose from 'mongoose';
import { Appointment, Complaint, DoctorProfile, Lab, Review, AuditLog } from '../models/index.js';
import { httpError } from '../utils/booking.js';
import { providerNames } from '../utils/names.js';
import { historyFor } from '../utils/audit.js';
import { toDateString } from '../utils/date.js';
import { COMPLAINT_STATUS, URGENT_COMPLAINT_CATEGORIES } from '../constants.js';
import { demoPatientScope } from '../services/demo.js';

const MAX_OPEN_COMPLAINTS = 5; // per patient, stops one account flooding the admin queue

// Admin action -> new status and audit log action
const CLOSE_ACTIONS = {
  resolve: { status: 'resolved', audit: 'resolve_complaint' },
  dismiss: { status: 'dismissed', audit: 'dismiss_complaint' },
};

const ADMIN_PATHS = { DoctorProfile: 'doctors', Lab: 'labs' };

const isUrgent = (complaint) => URGENT_COMPLAINT_CATEGORIES.includes(complaint.category);

const withTargetNames = async (complaints) => {
  const names = await providerNames(complaints.map((c) => ({ type: c.targetType, id: c.target })));
  return complaints.map((c) => ({ ...c, targetName: names.get(String(c.target)) || null }));
};

// ===================== Patient =====================

// POST /api/complaints   (patient)  body: { appointmentId, category, description }
export const createComplaint = async (req, res) => {
  const { appointmentId, category, description } = req.body;

  // The complaint must be about one of the patient's own bookings
  const appointment = await Appointment.findOne({ _id: appointmentId, patient: req.user._id }).select('type doctor lab').lean();
  if (!appointment) throw httpError(404, 'Appointment not found');

  const openCount = await Complaint.countDocuments({ patient: req.user._id, status: 'open' });
  if (openCount >= MAX_OPEN_COMPLAINTS) {
    throw httpError(429, 'You already have 5 open complaints. Please wait for our team to look at them.');
  }

  try {
    const complaint = await Complaint.create({
      patient: req.user._id,
      targetType: appointment.type === 'lab' ? 'Lab' : 'DoctorProfile',
      target: appointment.type === 'lab' ? appointment.lab : appointment.doctor,
      appointment: appointment._id,
      category,
      description,
    });
    res.status(201).json({ complaint: { id: complaint._id, status: complaint.status } });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'You already have an open complaint about this booking');
    throw error;
  }
};

// GET /api/complaints/mine   (patient)
export const getMyComplaints = async (req, res) => {
  const complaints = await Complaint.find({ patient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('appointment', 'date type')
    .lean();
  const named = await withTargetNames(complaints);

  res.json({
    complaints: named.map((c) => ({
      id: c._id,
      category: c.category,
      description: c.description,
      status: c.status,
      adminNote: c.adminNote,
      targetType: c.targetType,
      targetName: c.targetName,
      visitDate: c.appointment ? toDateString(c.appointment.date) : null,
      createdAt: c.createdAt,
      closedAt: c.closedAt,
    })),
  });
};

// ===================== Admin =====================

// Count complaints per status, e.g. { open: 3, resolved: 10, dismissed: 2 }
export const countComplaints = async (scope = {}) => {
  const counts = await Complaint.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
  const result = Object.fromEntries(COMPLAINT_STATUS.map((s) => [s, 0]));
  counts.forEach((c) => {
    result[c._id] = c.count;
  });
  return { ...result, urgentOpen: await Complaint.countDocuments({ ...scope, status: 'open', category: { $in: URGENT_COMPLAINT_CATEGORIES } }) };
};

// GET /api/admin/complaints?status=open
export const listComplaints = async (req, res) => {
  const status = COMPLAINT_STATUS.includes(req.query.status) ? req.query.status : 'open';
  const complaints = await Complaint.find({ status, ...(await demoPatientScope(req.user)) })
    .sort(status === 'open' ? { createdAt: 1 } : { closedAt: -1 }) // open: oldest first (fair queue)
    .limit(200)
    .populate('patient', 'name')
    .lean();

  // Open queue: urgent ones (fake provider, unsafe care, harassment) jump to the top
  if (status === 'open') complaints.sort((a, b) => isUrgent(b) - isUrgent(a));

  const named = await withTargetNames(complaints);
  res.json({
    status,
    complaints: named.map((c) => ({
      id: c._id,
      category: c.category,
      urgent: isUrgent(c),
      description: c.description,
      status: c.status,
      targetType: c.targetType,
      targetName: c.targetName,
      patientName: c.patient?.name || 'Unknown',
      createdAt: c.createdAt,
      closedAt: c.closedAt,
    })),
  });
};

// GET /api/admin/complaints/:id   - everything an admin needs to act
export const getComplaintDetail = async (req, res) => {
  const complaint = await Complaint.findOne({ _id: req.params.id, ...(await demoPatientScope(req.user)) })
    .populate('patient', 'name phone email')
    .populate({ path: 'appointment', populate: { path: 'test', select: 'name' } })
    .lean();
  if (!complaint) throw httpError(404, 'Complaint not found');

  const isLab = complaint.targetType === 'Lab';
  const [target, others, review, history] = await Promise.all([
    isLab
      ? Lab.findById(complaint.target).populate('user', 'name phone email').lean()
      : DoctorProfile.findById(complaint.target).populate('user', 'name phone email').lean(),
    Complaint.find({ targetType: complaint.targetType, target: complaint.target, _id: { $ne: complaint._id } })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('category status createdAt')
      .lean(),
    complaint.appointment ? Review.findOne({ appointment: complaint.appointment._id }).lean() : null,
    historyFor('Complaint', complaint._id, await demoPatientScope(req.user, 'admin')),
  ]);

  const a = complaint.appointment;
  res.json({
    complaint: {
      id: complaint._id,
      category: complaint.category,
      urgent: isUrgent(complaint),
      description: complaint.description,
      status: complaint.status,
      adminNote: complaint.adminNote,
      createdAt: complaint.createdAt,
      closedAt: complaint.closedAt,
    },
    patient: complaint.patient,
    target: target && {
      type: complaint.targetType,
      id: target._id,
      name: isLab ? target.name : `Dr. ${target.user?.name}`,
      contact: target.user && { name: target.user.name, phone: target.user.phone, email: target.user.email },
      verificationStatus: target.verificationStatus,
      ratingAvg: isLab ? undefined : target.ratingAvg,
      ratingCount: isLab ? undefined : target.ratingCount,
      // Where the admin can suspend this doctor or lab
      adminPath: `/admin/${ADMIN_PATHS[complaint.targetType]}/${target._id}`,
    },
    // The booking it is about. The patient's health note is left out: the admin does not need it.
    appointment: a && {
      type: a.type,
      date: toDateString(a.date),
      slot: a.slot,
      status: a.status,
      test: a.test?.name,
      price: a.price,
      homeCollection: a.homeCollection,
      cancelledBy: a.cancelledBy,
      cancelReason: a.cancelReason,
      referredToHospital: a.referredToHospital,
    },
    review: review && {
      behaviour: review.behaviour,
      waitTime: review.waitTime,
      explanation: review.explanation,
      feeFairness: review.feeFairness,
      overall: review.overall,
      comment: review.comment,
    },
    otherComplaints: others.map((o) => ({ id: o._id, category: o.category, status: o.status, createdAt: o.createdAt })),
    history,
  });
};

// PATCH /api/admin/complaints/:id   body: { action: 'resolve' | 'dismiss', note }
// The note is shown to the patient, and saved in the audit log with the same transaction.
export const closeComplaint = async (req, res) => {
  const rule = CLOSE_ACTIONS[req.body.action];
  const note = req.body.note;
  let updated;

  await mongoose.connection.transaction(async (session) => {
    const complaint = await Complaint.findOne({ _id: req.params.id, ...(await demoPatientScope(req.user)) }).session(session);
    if (!complaint) throw httpError(404, 'Complaint not found');
    if (complaint.status !== 'open') throw httpError(409, `This complaint is already ${complaint.status}`);

    complaint.status = rule.status;
    complaint.adminNote = note;
    complaint.closedBy = req.user._id;
    complaint.closedAt = new Date();
    updated = await complaint.save({ session });

    await AuditLog.create(
      [{ admin: req.user._id, action: rule.audit, targetType: 'Complaint', targetId: complaint._id, reason: note }],
      { session }
    );
  });

  res.json({ message: `Complaint ${updated.status}`, status: updated.status });
};
