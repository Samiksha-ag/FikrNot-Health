import mongoose from 'mongoose';
import { DoctorProfile, Clinic, AuditLog } from '../models/index.js';
import { viewUrl, SIGNED_LINK_MINUTES } from '../services/storage.js';
import { distanceInMetres } from '../utils/geo.js';
import { NMC_REGISTER_URL, VERIFICATION_STATUS } from '../constants.js';

const REVERIFY_AFTER_DAYS = 365;
const PHOTO_NEAR_PIN_METRES = 300;

// Which actions are allowed from which status, and where they lead
const TRANSITIONS = {
  approve: { from: ['pending'], to: 'verified' },
  reject: { from: ['pending'], to: 'rejected' },
  suspend: { from: ['verified'], to: 'suspended' },
  reinstate: { from: ['suspended'], to: 'verified' },
};

const USER_FIELDS = 'name phone email phoneVerified emailVerified createdAt';

// GET /api/admin/stats
export const getStats = async (req, res) => {
  const counts = await DoctorProfile.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]);
  const doctors = Object.fromEntries(VERIFICATION_STATUS.map((s) => [s, 0]));
  counts.forEach((c) => {
    doctors[c._id] = c.count;
  });
  res.json({ doctors });
};

// GET /api/admin/doctors?status=pending
export const listDoctors = async (req, res) => {
  const status = VERIFICATION_STATUS.includes(req.query.status) ? req.query.status : 'pending';

  const profiles = await DoctorProfile.find({ verificationStatus: status })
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
  const profile = await DoctorProfile.findById(req.params.id).populate('user', USER_FIELDS).lean();
  if (!profile) return res.status(404).json({ message: 'Application not found' });

  const clinic = await Clinic.findOne({ doctor: profile._id }).lean();
  const [pinLng, pinLat] = clinic?.location?.coordinates || [];

  const history = await AuditLog.find({ targetType: 'DoctorProfile', targetId: profile._id })
    .sort({ timestamp: -1 })
    .populate('admin', 'name')
    .lean();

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
      // For each photo: how far from the map pin was the phone when it was taken?
      photos: clinic.photos.map((photo) => {
        const hasGps = typeof photo.latitude === 'number' && typeof photo.longitude === 'number';
        const distance = hasGps ? distanceInMetres(photo.latitude, photo.longitude, pinLat, pinLng) : null;
        return {
          url: viewUrl(photo.file),
          takenAt: photo.takenAt,
          distanceFromPinMetres: distance,
          nearPin: distance === null ? null : distance <= PHOTO_NEAR_PIN_METRES,
        };
      }),
    },
    nmcRegisterUrl: NMC_REGISTER_URL,
    history: history.map((h) => ({
      action: h.action,
      reason: h.reason,
      admin: h.admin?.name || 'Unknown admin',
      timestamp: h.timestamp,
    })),
  });
};

// PATCH /api/admin/doctors/:id/status   body: { action, reason }
export const updateDoctorStatus = async (req, res) => {
  const { action, reason } = req.body;
  const rule = TRANSITIONS[action];

  let updated;
  await mongoose.connection.transaction(async (session) => {
    const profile = await DoctorProfile.findById(req.params.id).session(session);
    if (!profile) {
      const error = new Error('Application not found');
      error.status = 404;
      throw error;
    }
    if (!rule.from.includes(profile.verificationStatus)) {
      const error = new Error(`Cannot ${action} an application that is ${profile.verificationStatus}`);
      error.status = 409;
      throw error;
    }

    profile.verificationStatus = rule.to;
    if (action === 'approve' || action === 'reinstate') {
      profile.verifiedAt = new Date();
      profile.reVerifyBy = new Date(Date.now() + REVERIFY_AFTER_DAYS * 24 * 60 * 60 * 1000);
      profile.rejectionReason = undefined;
      profile.suspensionReason = undefined;
    }
    if (action === 'reject') profile.rejectionReason = reason;
    if (action === 'suspend') profile.suspensionReason = reason;
    updated = await profile.save({ session });

    // Every admin action is recorded. Same transaction: no status change without a log entry.
    await AuditLog.create(
      [
        {
          admin: req.user._id,
          action,
          targetType: 'DoctorProfile',
          targetId: profile._id,
          reason: reason || undefined,
        },
      ],
      { session }
    );
  });

  res.json({
    message: `Application ${rule.to}`,
    verificationStatus: updated.verificationStatus,
  });
};

// GET /api/admin/audit-logs
export const listAuditLogs = async (req, res) => {
  const logs = await AuditLog.find()
    .sort({ timestamp: -1 })
    .limit(100)
    .populate('admin', 'name')
    .lean();

  // Attach the doctor's name so the log is readable
  const doctorIds = logs.filter((l) => l.targetType === 'DoctorProfile').map((l) => l.targetId);
  const doctors = await DoctorProfile.find({ _id: { $in: doctorIds } })
    .populate('user', 'name')
    .select('user registrationNumber')
    .lean();
  const nameById = new Map(doctors.map((d) => [String(d._id), d.user?.name]));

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
