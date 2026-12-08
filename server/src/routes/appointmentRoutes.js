import { Router } from 'express';
import {
  createAppointment,
  createLabBooking,
  getMyAppointments,
  getDoctorAppointments,
  getLabBookings,
  updateAppointment,
} from '../controllers/appointmentController.js';
import { createRules, labBookingRules, updateRules } from '../validators/appointmentValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { bookingLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(protect);

// Patients with a verified mobile number can book (stops fake bookings)
const canBook = [authorize('patient'), requireVerified('phone'), bookingLimiter];
router.post('/', ...canBook, createRules, validate, createAppointment); // doctor visit
router.post('/lab', ...canBook, labBookingRules, validate, createLabBooking); // lab test

router.get('/mine', authorize('patient'), getMyAppointments);
router.get('/doctor', authorize('doctor'), getDoctorAppointments);
router.get('/lab', authorize('lab'), getLabBookings);

// Doctor: accept / cancel / complete / refer.  Lab: accept / cancel / complete.  Patient: cancel.
router.patch('/:id', authorize('patient', 'doctor', 'lab'), updateRules, validate, updateAppointment);

export default router;
