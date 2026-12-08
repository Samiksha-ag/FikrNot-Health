import { matchedData } from 'express-validator';
import { Lab, LabTestPrice, TestCatalog } from '../models/index.js';
import { uploadImage, deleteFiles } from '../services/storage.js';

// What a lab sees about its own application. Never includes document links.
const toLabView = (lab) => ({
  id: lab._id,
  name: lab.name,
  address: lab.address,
  latitude: lab.location.coordinates[1],
  longitude: lab.location.coordinates[0],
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
  documentsReceived: {
    registrationCertificate: Boolean(lab.documents?.registrationCertificate),
    addressProof: Boolean(lab.documents?.addressProof),
    labPhotos: lab.photos?.length || 0,
  },
});

// POST /api/labs/application   (lab account, verified phone + email, multipart form)
export const submitLabApplication = async (req, res) => {
  const userId = req.user._id;

  // One application at a time. A rejected lab may fix things and apply again.
  const existing = await Lab.findOne({ user: userId });
  if (existing && existing.verificationStatus !== 'rejected') {
    return res.status(409).json({ message: `You already have an application (status: ${existing.verificationStatus})` });
  }
  const oldFiles = existing
    ? [...Object.values(existing.toObject().documents || {}), ...(existing.photos || []).map((p) => p.file)]
    : [];

  // 1) Upload files. Certificate and address proof are private; photos are public.
  const folder = `fikrnot/labs/${userId}`;
  const { registrationCertificate, addressProof, labPhotos } = req.files;
  const uploads = await Promise.allSettled([
    uploadImage(registrationCertificate[0].buffer, { folder, isPrivate: true }),
    uploadImage(addressProof[0].buffer, { folder, isPrivate: true }),
    ...labPhotos.map((photo) => uploadImage(photo.buffer, { folder })),
  ]);
  const uploaded = uploads.filter((u) => u.status === 'fulfilled').map((u) => u.value);
  if (uploaded.length !== uploads.length) {
    await deleteFiles(uploaded);
    console.error('Upload failed:', uploads.find((u) => u.status === 'rejected').reason?.message);
    return res.status(502).json({ message: 'Could not upload your documents. Please try again.' });
  }
  const [certificateFile, addressProofFile, ...photoFiles] = uploaded;

  // 2) Save (a single document, so no transaction needed)
  const b = req.body;
  const now = new Date();
  const data = {
    user: userId,
    name: b.name,
    address: b.address,
    location: { type: 'Point', coordinates: [b.longitude, b.latitude] }, // [lng, lat]!
    timings: b.timings.map(({ day, open, close }) => ({ day, open, close })),
    registrationNumber: b.registrationNumber.toUpperCase(),
    registeredWith: b.registeredWith,
    nablAccredited: Boolean(b.nablAccredited),
    nablCertificateNumber: b.nablAccredited ? b.nablCertificateNumber || undefined : undefined,
    documents: { registrationCertificate: certificateFile, addressProof: addressProofFile },
    photos: photoFiles.map((file) => ({ file, takenAt: now, latitude: b.photoLatitude, longitude: b.photoLongitude })),
    verificationStatus: 'pending',
    rejectionReason: undefined,
    suspensionReason: undefined,
    submittedAt: now,
  };

  let lab;
  try {
    if (existing) {
      existing.set(data);
      lab = await existing.save();
    } else {
      lab = await Lab.create(data);
    }
  } catch (error) {
    await deleteFiles(uploaded);
    throw error;
  }

  await deleteFiles(oldFiles); // a re-application replaces the old files
  res.status(201).json({ application: toLabView(lab) });
};

// GET /api/labs/application/me   (lab)
export const getMyLabApplication = async (req, res) => {
  const lab = await Lab.findOne({ user: req.user._id });
  res.json({ application: lab ? toLabView(lab) : null });
};

// ---------- Test prices ----------

const myLab = async (userId) => {
  const lab = await Lab.findOne({ user: userId }).select('_id verificationStatus').lean();
  if (!lab) throw Object.assign(new Error('Apply for verification before adding prices'), { status: 404 });
  return lab;
};

// GET /api/labs/prices/me   (lab)
export const getMyPrices = async (req, res) => {
  const lab = await myLab(req.user._id);
  const prices = await LabTestPrice.find({ lab: lab._id }).populate('test', 'name category').lean();
  res.json({
    verificationStatus: lab.verificationStatus,
    prices: prices
      .filter((p) => p.test)
      .map((p) => ({
        testId: p.test._id,
        testName: p.test.name,
        category: p.test.category,
        price: p.price,
        reportTimeHours: p.reportTimeHours,
        homeCollection: p.homeCollection,
      })),
  });
};

// PUT /api/labs/prices/:testId   body: { price, reportTimeHours, homeCollection }  (add or update)
export const upsertPrice = async (req, res) => {
  const lab = await myLab(req.user._id);
  const { testId, price, reportTimeHours, homeCollection = false } = matchedData(req);

  if (!(await TestCatalog.exists({ _id: testId }))) {
    return res.status(404).json({ message: 'This test is not in our catalog' });
  }
  const saved = await LabTestPrice.findOneAndUpdate(
    { lab: lab._id, test: testId },
    { price, reportTimeHours, homeCollection },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ price: { testId, price: saved.price, reportTimeHours: saved.reportTimeHours, homeCollection: saved.homeCollection } });
};

// DELETE /api/labs/prices/:testId   (lab no longer offers this test)
export const deletePrice = async (req, res) => {
  const lab = await myLab(req.user._id);
  await LabTestPrice.deleteOne({ lab: lab._id, test: req.params.testId });
  res.json({ message: 'Removed' });
};

// ---------- Public test catalog ----------

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/tests?q=sugar   - search by name or any alias (Hindi / Hinglish / common name)
export const listTests = async (req, res) => {
  const { q } = matchedData(req, { locations: ['query'] });
  const filter = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: pattern }, { aliases: pattern }];
  }
  const tests = await TestCatalog.find(filter).sort({ category: 1, name: 1 }).limit(100).lean();
  res.json({
    tests: tests.map((t) => ({ id: t._id, name: t.name, category: t.category, description: t.description, aliases: t.aliases })),
  });
};
