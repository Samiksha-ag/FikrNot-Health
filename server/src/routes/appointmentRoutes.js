import { Router } from 'express';
import {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointment,
} from '../controllers/appointmentController.js';
import { createRules, updateRules } from '../validators/appointmentValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { bookingLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(protect);

// Patients with a verified mobile number can book (stops fake bookings)
router.post('/', authorize('patient'), requireVerified('phone'), bookingLimiter, createRules, validate, createAppointment);
router.get('/mine', authorize('patient'), getMyAppointments);
router.get('/doctor', authorize('doctor'), getDoctorAppointments);

// Doctor: accept / cancel / complete / refer.  Patient: cancel.
router.patch('/:id', authorize('patient', 'doctor'), updateRules, validate, updateAppointment);

export default router;
