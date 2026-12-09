import { Router } from 'express';
import {
  getStats,
  listDoctors,
  getDoctorDetail,
  updateDoctorStatus,
  listAuditLogs,
  listLabs,
  getLabDetail,
  updateLabStatus,
  listPharmacies,
  getPharmacyDetail,
  updatePharmacyStatus,
} from '../controllers/adminController.js';
import { listComplaints, getComplaintDetail, closeComplaint } from '../controllers/complaintController.js';
import { idParamRule, statusChangeRules } from '../validators/adminValidators.js';
import { closeComplaintRules } from '../validators/complaintValidators.js';
import { listFeedback, updateFeedback } from '../controllers/feedbackController.js';
import { updateFeedbackRules } from '../validators/feedbackValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Every route in this file: logged in + admin role
router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/doctors', listDoctors);
router.get('/doctors/:id', idParamRule, validate, getDoctorDetail);
router.patch('/doctors/:id/status', statusChangeRules, validate, updateDoctorStatus);
router.get('/labs', listLabs);
router.get('/labs/:id', idParamRule, validate, getLabDetail);
router.patch('/labs/:id/status', statusChangeRules, validate, updateLabStatus);
router.get('/pharmacies', listPharmacies);
router.get('/pharmacies/:id', idParamRule, validate, getPharmacyDetail);
router.patch('/pharmacies/:id/status', statusChangeRules, validate, updatePharmacyStatus);
router.get('/complaints', listComplaints);
router.get('/complaints/:id', idParamRule, validate, getComplaintDetail);
router.patch('/complaints/:id', closeComplaintRules, validate, closeComplaint);
router.get('/feedback', listFeedback);
router.patch('/feedback/:id', updateFeedbackRules, validate, updateFeedback);
router.get('/audit-logs', listAuditLogs);

export default router;
