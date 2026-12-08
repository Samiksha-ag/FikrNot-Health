import { Router } from 'express';
import { createComplaint, getMyComplaints } from '../controllers/complaintController.js';
import { createComplaintRules } from '../validators/complaintValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { complaintLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Patients only. Complaints are private: doctors and labs never see them.
router.use(protect, authorize('patient'));

router.post('/', complaintLimiter, createComplaintRules, validate, createComplaint);
router.get('/mine', getMyComplaints);

export default router;
