import mongoose from 'mongoose';
import { DoctorProfile, Clinic } from '../models/index.js';
import { uploadImage, deleteFiles } from '../services/storage.js';

// What a doctor sees about their own application.
// Never includes document links: only whether each document was received.
const toDoctorView = (profile, clinic) => ({
  id: profile._id,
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
  documentsReceived: {
    maskedAadhaar: Boolean(profile.documents?.maskedAadhaar),
    selfie: Boolean(profile.documents?.selfie),
    addressProof: Boolean(clinic?.addressProof),
    clinicPhotos: clinic?.photos?.length || 0,
  },
  clinic: clinic && {
    name: clinic.name,
    address: clinic.address,
    latitude: clinic.location.coordinates[1],
    longitude: clinic.location.coordinates[0],
  },
});

// POST /api/doctors/application   (doctor, verified phone + email, multipart form)
export const submitApplication = async (req, res) => {
  const userId = req.user._id;

  // One application at a time. A rejected doctor may fix things and apply again.
  const existing = await DoctorProfile.findOne({ user: userId });
  if (existing && existing.verificationStatus !== 'rejected') {
    return res.status(409).json({
      message: `You already have an application (status: ${existing.verificationStatus})`,
    });
  }
  // Remember the old files now (before we overwrite anything) so we can delete them later
  const oldClinic = existing ? await Clinic.findOne({ doctor: existing._id }).lean() : null;
  const oldFiles = existing
    ? [
        ...Object.values(existing.toObject().documents || {}),
        oldClinic?.addressProof,
        ...(oldClinic?.photos || []).map((p) => p.file),
      ]
    : [];

  // 1) Upload all files to Cloudinary in parallel. Identity documents are private.
  const folder = `fikrnot/doctors/${userId}`;
  const { maskedAadhaar, selfie, addressProof, clinicPhotos } = req.files;
  const uploads = await Promise.allSettled([
    uploadImage(maskedAadhaar[0].buffer, { folder, isPrivate: true }),
    uploadImage(selfie[0].buffer, { folder, isPrivate: true }),
    uploadImage(addressProof[0].buffer, { folder, isPrivate: true }),
    ...clinicPhotos.map((photo) => uploadImage(photo.buffer, { folder })),
  ]);

  const uploaded = uploads.filter((u) => u.status === 'fulfilled').map((u) => u.value);
  if (uploaded.length !== uploads.length) {
    await deleteFiles(uploaded); // don't leave half an application's files behind
    const reason = uploads.find((u) => u.status === 'rejected').reason;
    console.error('Upload failed:', reason?.message);
    return res.status(502).json({ message: 'Could not upload your documents. Please try again.' });
  }
  const [aadhaarFile, selfieFile, addressProofFile, ...photoFiles] = uploaded;

  const b = req.body;
  const takenAt = new Date();
  const profileData = {
    user: userId,
    registrationNumber: b.registrationNumber.toUpperCase(),
    stateCouncil: b.stateCouncil,
    qualification: b.qualification,
    specialty: b.specialty,
    fee: b.fee,
    languages: b.languages,
    gender: b.gender,
    timings: b.timings.map(({ day, open, close }) => ({ day, open, close })),
    aadhaarLast4: b.aadhaarLast4,
    documents: { maskedAadhaar: aadhaarFile, selfie: selfieFile },
    verificationStatus: 'pending',
    rejectionReason: undefined,
    submittedAt: takenAt,
  };

  // 2) Save profile + clinic together in a transaction: either both are saved or neither is
  let profile;
  let clinic;
  try {
    await mongoose.connection.transaction(async (session) => {
      if (existing) {
        existing.set(profileData);
        profile = await existing.save({ session });
      } else {
        [profile] = await DoctorProfile.create([profileData], { session });
      }

      const clinicData = {
        doctor: profile._id,
        name: b.clinicName,
        address: b.clinicAddress,
        location: { type: 'Point', coordinates: [b.longitude, b.latitude] }, // [lng, lat]!
        photos: photoFiles.map((file) => ({
          file,
          takenAt,
          latitude: b.photoLatitude,
          longitude: b.photoLongitude,
        })),
        addressProof: addressProofFile,
      };
      clinic = await Clinic.findOneAndUpdate({ doctor: profile._id }, clinicData, {
        upsert: true,
        new: true,
        runValidators: true,
        session,
      });
    });
  } catch (error) {
    await deleteFiles(uploaded);
    throw error; // the central error handler sends the response
  }

  // 3) A re-application replaces the old files, so delete those
  await deleteFiles(oldFiles);

  res.status(201).json({ application: toDoctorView(profile, clinic) });
};

// GET /api/doctors/application/me   (doctor)
export const getMyApplication = async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id });
  if (!profile) return res.json({ application: null });
  const clinic = await Clinic.findOne({ doctor: profile._id });
  res.json({ application: toDoctorView(profile, clinic) });
};
