import mongoose from 'mongoose';
import { DoctorProfile, Clinic, Lab, Pharmacy, AuditLog, Complaint, Feedback } from '../models/index.js';
import { historyFor } from '../utils/audit.js';
import { providerNames } from '../utils/names.js';
import { countComplaints } from './complaintController.js';
import { countNewFeedback } from './feedbackController.js';
import { viewUrl, SIGNED_LINK_MINUTES } from '../services/storage.js';
import { distanceInMetres } from '../utils/geo.js';
import { NMC_REGISTER_URL, VERIFICATION_STATUS } from '../constants.js';
import { demoScope, demoPatientScope } from '../services/demo.js';

// A demo admin (one-click 'Try demo') works in a sandbox: it only sees demo applications,
// complaints from demo patients and audit entries made by demo admins. Real documents,
// real patients and real admin actions stay hidden from it.

const REVERIFY_AFTER_DAYS = 365;
const PHOTO_NEAR_PIN_METRES = 300;

// Which actions are allowed from which status, and where they lead (same for doctors, labs and stores)
const TRANSITIONS = {
  approve: { from: ['pending'], to: 'verified' },
  reject: { from: ['pending'], to: 'rejected' },
  suspend: { from: ['verified'], to: 'suspended' },
  reinstate: { from: ['suspended'], to: 'verified' },
};

const USER_FIELDS = 'name phone email phoneVerified emailVerified createdAt';

const httpError = (status, message) => Object.assign(new Error(message), { status });

// Count applications per status, e.g. { pending: 2, verified: 5, rejected: 0, suspended: 0 }
const countByStatus = async (Model, scope = {}) => {
  const counts = await Model.aggregate([{ $match: scope }, { $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]);
  const result = Object.fromEntries(VERIFICATION_STATUS.map((s) => [s, 0]));
  counts.forEach((c) => {
    result[c._id] = c.count;
  });
  return result;
};

const statusFromQuery = (value) => (VERIFICATION_STATUS.includes(value) ? value : 'pending');

// For each photo: how far from the map pin was the phone when it was taken?
const photosWithDistance = (photos = [], pinLat, pinLng) =>
  photos.map((photo) => {
    const hasGps = typeof photo.latitude === 'number' && typeof photo.longitude === 'number';
    const distance = hasGps ? distanceInMetres(photo.latitude, photo.longitude, pinLat, pinLng) : null;
    return {
      url: viewUrl(photo.file),
      takenAt: photo.takenAt,
      distanceFromPinMetres: distance,
      nearPin: distance === null ? null : distance <= PHOTO_NEAR_PIN_METRES,
    };
  });

// Approve / reject / suspend / reinstate a doctor or lab.
// The status change and its audit log entry are saved together in one transaction.
const changeStatus = async ({ Model, targetType, id, action, reason, admin }) => {
  const rule = TRANSITIONS[action];
  let updated;
  await mongoose.connection.transaction(async (session) => {
    const item = await Model.findOne({ _id: id, ...demoScope(admin) }).session(session);
    if (!item) throw httpError(404, 'Application not found');
    if (!rule.from.includes(item.verificationStatus)) {
      throw httpError(409, `Cannot ${action} an application that is ${item.verificationStatus}`);
    }

    item.verificationStatus = rule.to;
    if (action === 'approve' || action === 'reinstate') {
      item.verifiedAt = new Date();
      item.reVerifyBy = new Date(Date.now() + REVERIFY_AFTER_DAYS * 24 * 60 * 60 * 1000);
      item.rejectionReason = undefined;
      item.suspensionReason = undefined;
    }
    if (action === 'reject') item.rejectionReason = reason;
    if (action === 'suspend') item.suspensionReason = reason;
    updated = await item.save({ session });

    await AuditLog.create(
      [{ admin: admin._id, action, targetType, targetId: item._id, reason: reason || undefined }],
      { session }
    );
  });
  return { message: `Application ${rule.to}`, verificationStatus: updated.verificationStatus };
};

// GET /api/admin/stats
export const getStats = async (req, res) => {
  const scope = demoScope(req.user);
  const [doctors, labs, pharmacies, complaints, newFeedback] = await Promise.all([
    countByStatus(DoctorProfile, scope),
    countByStatus(Lab, scope),
    countByStatus(Pharmacy, scope),
    countComplaints(await demoPatientScope(req.user)),
    countNewFeedback(await demoPatientScope(req.user, 'user')),
  ]);
  res.json({ doctors, labs, pharmacies, complaints, feedback: { new: newFeedback } });
};

// ===================== Doctors =====================

// GET /api/admin/doctors?status=pending
export const listDoctors = async (req, res) => {
  const status = statusFromQuery(req.query.status);
  const profiles = await DoctorProfile.find({ verificationStatus: status, ...demoScope(req.user) })
    .sort({ submittedAt: status === 'pending' ? 1 : -1 }) // pending: oldest first (fair queue)
    .limit(100)
    .populate('user', USER_FIELDS)
    .lean();

  const clinics = await Clinic.find({ doctor: { $in: profiles.map((p) => p._id) } })
    .select('doctor name address')
    .lean();
  const clinicByDoctor = new Map(clinics.map((c) => [String(c.doctor), c]));

  res.json({
    status,
    doctors: profiles.map((p) => ({
      id: p._id,
      user: p.user,
      registrationNumber: p.registrationNumber,
      stateCouncil: p.stateCouncil,
      qualification: p.qualification,
      specialty: p.specialty,
      fee: p.fee,
      verificationStatus: p.verificationStatus,
      submittedAt: p.submittedAt,
      verifiedAt: p.verifiedAt,
      clinic: clinicByDoctor.get(String(p._id)) || null,
    })),
  });
};

// GET /api/admin/doctors/:id  - everything an admin needs to decide
export const getDoctorDetail = async (req, res) => {
  const profile = await DoctorProfile.findOne({ _id: req.params.id, ...demoScope(req.user) }).populate('user', USER_FIELDS).lean();
  if (!profile) return res.status(404).json({ message: 'Application not found' });

  const clinic = await Clinic.findOne({ doctor: profile._id }).lean();
  const [pinLng, pinLat] = clinic?.location?.coordinates || [];

  res.json({
    doctor: {
      id: profile._id,
      user: profile.user,
      registrationNumber: profile.registrationNumber,
      stateCouncil: profile.stateCouncil,
      qualification: profile.qualification,
      specialty: profile.specialty,
      fee: profile.fee,
      languages: profile.languages,
      gender: profile.gender,
      timings: profile.timings,
      aadhaarLast4: profile.aadhaarLast4,
      verificationStatus: profile.verificationStatus,
      rejectionReason: profile.rejectionReason,
      suspensionReason: profile.suspensionReason,
      submittedAt: profile.submittedAt,
      verifiedAt: profile.verifiedAt,
      reVerifyBy: profile.reVerifyBy,
      // Short-lived signed links for private identity documents
      documents: {
        maskedAadhaar: viewUrl(profile.documents?.maskedAadhaar),
        selfie: viewUrl(profile.documents?.selfie),
        addressProof: viewUrl(clinic?.addressProof),
        linksExpireInMinutes: SIGNED_LINK_MINUTES,
      },
    },
    clinic: clinic && {
      name: clinic.name,
      address: clinic.address,
      latitude: pinLat,
      longitude: pinLng,
      photos: photosWithDistance(clinic.photos, pinLat, pinLng),
    },
    nmcRegisterUrl: NMC_REGISTER_URL,
    history: await historyFor('DoctorProfile', profile._id, await demoPatientScope(req.user, 'admin')),
  });
};

// PATCH /api/admin/doctors/:id/status   body: { action, reason }
export const updateDoctorStatus = async (req, res) => {
  const result = await changeStatus({
    Model: DoctorProfile,
    targetType: 'DoctorProfile',
    id: req.params.id,
    action: req.body.action,
    reason: req.body.reason,
    admin: req.user,
  });
  res.json(result);
};

// ===================== Labs =====================

// GET /api/admin/labs?status=pending
export const listLabs = async (req, res) => {
  const status = statusFromQuery(req.query.status);
  const labs = await Lab.find({ verificationStatus: status, ...demoScope(req.user) })
    .sort({ submittedAt: status === 'pending' ? 1 : -1 })
    .limit(100)
    .populate('user', USER_FIELDS)
    .lean();

  res.json({
    status,
    labs: labs.map((lab) => ({
      id: lab._id,
      user: lab.user,
      name: lab.name,
      address: lab.address,
      registrationNumber: lab.registrationNumber,
      registeredWith: lab.registeredWith,
      nablAccredited: lab.nablAccredited,
      verificationStatus: lab.verificationStatus,
      submittedAt: lab.submittedAt,
      verifiedAt: lab.verifiedAt,
    })),
  });
};

// GET /api/admin/labs/:id
export const getLabDetail = async (req, res) => {
  const lab = await Lab.findOne({ _id: req.params.id, ...demoScope(req.user) }).populate('user', USER_FIELDS).lean();
  if (!lab) return res.status(404).json({ message: 'Application not found' });
  const [pinLng, pinLat] = lab.location.coordinates;

  res.json({
    lab: {
      id: lab._id,
      user: lab.user,
      name: lab.name,
      address: lab.address,
      latitude: pinLat,
      longitude: pinLng,
      timings: lab.timings,
      registrationNumber: lab.registrationNumber,
      registeredWith: lab.registeredWith,
      nablAccredited: lab.nablAccredited,
      nablCertificateNumber: lab.nablCertificateNumber,
      verificationStatus: lab.verificationStatus,
      rejectionReason: lab.rejectionReason,
      suspensionReason: lab.suspensionReason,
      submittedAt: lab.submittedAt,
      verifiedAt: lab.verifiedAt,
      reVerifyBy: lab.reVerifyBy,
      documents: {
        registrationCertificate: viewUrl(lab.documents?.registrationCertificate),
        addressProof: viewUrl(lab.documents?.addressProof),
        linksExpireInMinutes: SIGNED_LINK_MINUTES,
      },
      photos: photosWithDistance(lab.photos, pinLat, pinLng),
    },
    history: await historyFor('Lab', lab._id, await demoPatientScope(req.user, 'admin')),
  });
};

// PATCH /api/admin/labs/:id/status   body: { action, reason }
export const updateLabStatus = async (req, res) => {
  const result = await changeStatus({
    Model: Lab,
    targetType: 'Lab',
    id: req.params.id,
    action: req.body.action,
    reason: req.body.reason,
    admin: req.user,
  });
  res.json(result);
};

// ===================== Medical stores =====================

// GET /api/admin/pharmacies?status=pending
export const listPharmacies = async (req, res) => {
  const status = statusFromQuery(req.query.status);
  const stores = await Pharmacy.find({ verificationStatus: status, ...demoScope(req.user) })
    .sort({ submittedAt: status === 'pending' ? 1 : -1 })
    .limit(100)
    .populate('user', USER_FIELDS)
    .lean();

  res.json({
    status,
    pharmacies: stores.map((store) => ({
      id: store._id,
      user: store.user,
      name: store.name,
      address: store.address,
      drugLicenceNumber: store.drugLicenceNumber,
      pharmacistName: store.pharmacistName,
      pharmacyCouncil: store.pharmacyCouncil,
      verificationStatus: store.verificationStatus,
      submittedAt: store.submittedAt,
      verifiedAt: store.verifiedAt,
    })),
  });
};

// GET /api/admin/pharmacies/:id
export const getPharmacyDetail = async (req, res) => {
  const store = await Pharmacy.findOne({ _id: req.params.id, ...demoScope(req.user) }).populate('user', USER_FIELDS).lean();
  if (!store) return res.status(404).json({ message: 'Application not found' });
  const [pinLng, pinLat] = store.location.coordinates;

  res.json({
    pharmacy: {
      id: store._id,
      user: store.user,
      name: store.name,
      address: store.address,
      latitude: pinLat,
      longitude: pinLng,
      timings: store.timings,
      deliveryRadiusKm: store.deliveryRadiusKm,
      drugLicenceNumber: store.drugLicenceNumber,
      pharmacistName: store.pharmacistName,
      pharmacistRegistrationNumber: store.pharmacistRegistrationNumber,
      pharmacyCouncil: store.pharmacyCouncil,
      verificationStatus: store.verificationStatus,
      rejectionReason: store.rejectionReason,
      suspensionReason: store.suspensionReason,
      submittedAt: store.submittedAt,
      verifiedAt: store.verifiedAt,
      reVerifyBy: store.reVerifyBy,
      // Short-lived signed links for the private documents
      documents: {
        drugLicence: viewUrl(store.documents?.drugLicence),
        pharmacistCertificate: viewUrl(store.documents?.pharmacistCertificate),
        addressProof: viewUrl(store.documents?.addressProof),
        linksExpireInMinutes: SIGNED_LINK_MINUTES,
      },
      photos: photosWithDistance(store.photos, pinLat, pinLng),
    },
    history: await historyFor('Pharmacy', store._id, await demoPatientScope(req.user, 'admin')),
  });
};

// PATCH /api/admin/pharmacies/:id/status   body: { action, reason }
export const updatePharmacyStatus = async (req, res) => {
  const result = await changeStatus({
    Model: Pharmacy,
    targetType: 'Pharmacy',
    id: req.params.id,
    action: req.body.action,
    reason: req.body.reason,
    admin: req.user,
  });
  res.json(result);
};

// ===================== Audit log =====================

// GET /api/admin/audit-logs
export const listAuditLogs = async (req, res) => {
  const logs = await AuditLog.find(await demoPatientScope(req.user, 'admin')).sort({ timestamp: -1 }).limit(100).populate('admin', 'name').lean();

  // Attach readable names: "Dr. <name>" for doctors, the lab name for labs,
  // and "Complaint about <doctor or lab>" for complaints
  const complaints = await Complaint.find({ _id: { $in: logs.filter((l) => l.targetType === 'Complaint').map((l) => l.targetId) } })
    .select('targetType target')
    .lean();
  const nameById = await providerNames([
    ...logs.filter((l) => ['DoctorProfile', 'Lab', 'Pharmacy'].includes(l.targetType)).map((l) => ({ type: l.targetType, id: l.targetId })),
    ...complaints.map((c) => ({ type: c.targetType, id: c.target })),
  ]);
  complaints.forEach((c) => {
    const about = nameById.get(String(c.target));
    nameById.set(String(c._id), about ? `Complaint about ${about}` : 'Complaint');
  });
  // Feedback: a short quote, e.g. 'Feedback (4/5): "Easy to book..."'
  const feedback = await Feedback.find({ _id: { $in: logs.filter((l) => l.targetType === 'Feedback').map((l) => l.targetId) } })
    .select('rating message')
    .lean();
  feedback.forEach((f) => {
    const quote = f.message.length > 40 ? `${f.message.slice(0, 40)}…` : f.message;
    nameById.set(String(f._id), `Feedback (${f.rating}/5): "${quote}"`);
  });

  res.json({
    logs: logs.map((l) => ({
      id: l._id,
      action: l.action,
      reason: l.reason,
      admin: l.admin?.name || 'Unknown admin',
      targetType: l.targetType,
      targetId: l.targetId,
      targetName: nameById.get(String(l.targetId)) || null,
      timestamp: l.timestamp,
    })),
  });
};
