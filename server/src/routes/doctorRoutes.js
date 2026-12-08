import { Router } from 'express';
import { submitApplication, getMyApplication } from '../controllers/doctorController.js';
import { applicationRules } from '../validators/doctorValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { doctorApplicationUpload } from '../middleware/upload.js';

const router = Router();

// Only logged-in doctors with a verified mobile number AND email can apply.
// Order matters: Multer must run before the rules so req.body and req.files exist.
router.post(
  '/application',
  protect,
  authorize('doctor'),
  requireVerified('phone', 'email'),
  doctorApplicationUpload,
  applicationRules,
  validate,
  submitApplication
);

router.get('/application/me', protect, authorize('doctor'), getMyApplication);

export default router;
