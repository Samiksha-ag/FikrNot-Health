import { Pharmacy } from '../models/index.js';
import { uploadImage, deleteFiles } from '../services/storage.js';

// What a store sees about its own application. Never includes document links.
export const toPharmacyView = (store) => ({
  id: store._id,
  name: store.name,
  address: store.address,
  latitude: store.location.coordinates[1],
  longitude: store.location.coordinates[0],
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
  documentsReceived: {
    drugLicence: Boolean(store.documents?.drugLicence),
    pharmacistCertificate: Boolean(store.documents?.pharmacistCertificate),
    addressProof: Boolean(store.documents?.addressProof),
    storePhotos: store.photos?.length || 0,
  },
});

// POST /api/pharmacies/application   (pharmacy account, verified phone + email, multipart form)
export const submitPharmacyApplication = async (req, res) => {
  const userId = req.user._id;

  // One application at a time. A rejected store may fix things and apply again.
  const existing = await Pharmacy.findOne({ user: userId });
  if (existing && existing.verificationStatus !== 'rejected') {
    return res.status(409).json({ message: `You already have an application (status: ${existing.verificationStatus})` });
  }
  const oldFiles = existing
    ? [...Object.values(existing.toObject().documents || {}), ...(existing.photos || []).map((p) => p.file)]
    : [];

  // 1) Upload files. Licence, pharmacist certificate and address proof are private; photos are public.
  const folder = `fikrnot/pharmacies/${userId}`;
  const { drugLicence, pharmacistCertificate, addressProof, storePhotos } = req.files;
  const uploads = await Promise.allSettled([
    uploadImage(drugLicence[0].buffer, { folder, isPrivate: true }),
    uploadImage(pharmacistCertificate[0].buffer, { folder, isPrivate: true }),
    uploadImage(addressProof[0].buffer, { folder, isPrivate: true }),
    ...storePhotos.map((photo) => uploadImage(photo.buffer, { folder })),
  ]);
  const uploaded = uploads.filter((u) => u.status === 'fulfilled').map((u) => u.value);
  if (uploaded.length !== uploads.length) {
    await deleteFiles(uploaded);
    console.error('Upload failed:', uploads.find((u) => u.status === 'rejected').reason?.message);
    return res.status(502).json({ message: 'Could not upload your documents. Please try again.' });
  }
  const [licenceFile, certificateFile, addressProofFile, ...photoFiles] = uploaded;

  // 2) Save (a single document, so no transaction needed)
  const b = req.body;
  const now = new Date();
  const data = {
    user: userId,
    name: b.name,
    address: b.address,
    location: { type: 'Point', coordinates: [b.longitude, b.latitude] }, // [lng, lat]!
    timings: b.timings.map(({ day, open, close }) => ({ day, open, close })),
    deliveryRadiusKm: b.deliveryRadiusKm,
    drugLicenceNumber: b.drugLicenceNumber.toUpperCase(),
    pharmacistName: b.pharmacistName,
    pharmacistRegistrationNumber: b.pharmacistRegistrationNumber.toUpperCase(),
    pharmacyCouncil: b.pharmacyCouncil,
    documents: { drugLicence: licenceFile, pharmacistCertificate: certificateFile, addressProof: addressProofFile },
    photos: photoFiles.map((file) => ({ file, takenAt: now, latitude: b.photoLatitude, longitude: b.photoLongitude })),
    verificationStatus: 'pending',
    rejectionReason: undefined,
    suspensionReason: undefined,
    submittedAt: now,
  };

  let store;
  try {
    if (existing) {
      existing.set(data);
      store = await existing.save();
    } else {
      store = await Pharmacy.create(data);
    }
  } catch (error) {
    await deleteFiles(uploaded);
    throw error;
  }

  await deleteFiles(oldFiles); // a re-application replaces the old files
  res.status(201).json({ application: toPharmacyView(store) });
};

// GET /api/pharmacies/application/me   (pharmacy)
export const getMyPharmacyApplication = async (req, res) => {
  const store = await Pharmacy.findOne({ user: req.user._id });
  res.json({ application: store ? toPharmacyView(store) : null });
};
