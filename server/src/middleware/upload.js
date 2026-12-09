import multer from 'multer';

// Multer reads multipart/form-data (forms with files).
// memoryStorage: files stay in RAM as a Buffer and go straight to Cloudinary.
// (Render's disk is wiped on every restart, so we never save files locally.)

const MAX_FILE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 7, fields: 30 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    const error = new Error('Only JPG, PNG or WebP images are allowed');
    error.status = 400;
    cb(error);
  },
});

// The files a doctor sends with their application
export const doctorApplicationUpload = upload.fields([
  { name: 'maskedAadhaar', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
  { name: 'clinicPhotos', maxCount: 4 },
]);

// Friendly messages for Multer's own errors (used by the central error handler)
export const multerMessage = (error) => {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return `Each file must be smaller than ${MAX_FILE_MB} MB`;
    case 'LIMIT_FILE_COUNT':
    case 'LIMIT_UNEXPECTED_FILE':
      return 'Too many files, or a file was sent in the wrong field';
    default:
      return 'There was a problem with the uploaded files';
  }
};

// The files a lab sends with its application
export const labApplicationUpload = upload.fields([
  { name: 'registrationCertificate', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
  { name: 'labPhotos', maxCount: 4 },
]);

// The files a medical store sends with its application
export const pharmacyApplicationUpload = upload.fields([
  { name: 'drugLicence', maxCount: 1 },
  { name: 'pharmacistCertificate', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
  { name: 'storePhotos', maxCount: 4 },
]);

// One prescription photo with a medicine order
export const prescriptionUpload = upload.single('prescription');
