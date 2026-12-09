import { Router } from 'express';
import { createFeedback, getPublicFeedback } from '../controllers/feedbackController.js';
import { createFeedbackRules } from '../validators/feedbackValidators.js';
import { validate } from '../middleware/validate.js';
import { optionalAuth } from '../middleware/auth.js';
import { appFeedbackLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Anyone can send feedback (guests too); it is always optional
router.post('/', appFeedbackLimiter, optionalAuth, createFeedbackRules, validate, createFeedback);
// Feedback an admin chose for the home page
router.get('/public', getPublicFeedback);

export default router;
