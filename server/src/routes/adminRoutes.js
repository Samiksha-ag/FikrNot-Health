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
} from '../controllers/adminController.js';
import { idParamRule, statusChangeRules } from '../validators/adminValidators.js';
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
router.get('/audit-logs', listAuditLogs);

export default router;
