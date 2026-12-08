import { Router } from 'express';
import { createReview, getMyDoctorReviews, replyToReview } from '../controllers/reviewController.js';
import { createReviewRules, replyRules, reviewPageRules } from '../validators/reviewValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { reviewLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(protect);

// Patient rates a completed doctor visit
router.post('/', authorize('patient'), reviewLimiter, createReviewRules, validate, createReview);

// Doctor reads their reviews and replies publicly
router.get('/doctor', authorize('doctor'), reviewPageRules, validate, getMyDoctorReviews);
router.patch('/:id/reply', authorize('doctor'), replyRules, validate, replyToReview);

export default router;
