import { Router } from 'express';
import { getPublicStats } from '../controllers/statsController.js';
import { searchLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Public: real vs demo provider counts for the home page "pilot status"
router.get('/public', searchLimiter, getPublicStats);

export default router;
