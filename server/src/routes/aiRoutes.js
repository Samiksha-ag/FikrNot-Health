import { Router } from 'express';
import { assist } from '../controllers/aiController.js';
import { assistRules } from '../validators/aiValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { aiIpLimiter, aiUserLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Patients with a verified mobile number only: stops throwaway accounts using up the free AI quota
router.post('/assist', aiIpLimiter, protect, authorize('patient'), requireVerified('phone'), aiUserLimiter, assistRules, validate, assist);

export default router;
