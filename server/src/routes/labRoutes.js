import { Router } from 'express';
import {
  submitLabApplication,
  getMyLabApplication,
  getMyPrices,
  upsertPrice,
  deletePrice,
} from '../controllers/labController.js';
import { labApplicationRules, priceRules, testIdRule } from '../validators/labValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { labApplicationUpload } from '../middleware/upload.js';

const router = Router();

// Only logged-in lab accounts with a verified mobile number AND email can apply.
// Multer runs before the rules so req.body and req.files exist.
router.post(
  '/application',
  protect,
  authorize('lab'),
  requireVerified('phone', 'email'),
  labApplicationUpload,
  labApplicationRules,
  validate,
  submitLabApplication
);
router.get('/application/me', protect, authorize('lab'), getMyLabApplication);

// A lab's own test prices
router.get('/prices/me', protect, authorize('lab'), getMyPrices);
router.put('/prices/:testId', protect, authorize('lab'), priceRules, validate, upsertPrice);
router.delete('/prices/:testId', protect, authorize('lab'), testIdRule, validate, deletePrice);

export default router;
