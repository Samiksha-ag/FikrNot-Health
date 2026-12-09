import { Router } from 'express';
import {
  getStoresNearby,
  createOrder,
  getMyOrders,
  getMyOrder,
  chooseStore,
  cancelMyOrder,
  getStoreOrders,
  getStoreOrder,
  sendQuote,
  declineOrder,
  updateStoreOrder,
} from '../controllers/medicineOrderController.js';
import {
  nearbyRules,
  createOrderRules,
  orderIdRule,
  chooseRules,
  patientCancelRules,
  quoteRules,
  declineRules,
  storeStatusRules,
} from '../validators/pharmacyValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { bookingLimiter, searchLimiter } from '../middleware/rateLimit.js';
import { prescriptionUpload } from '../middleware/upload.js';

const router = Router();

// Public: which verified stores deliver here (no prescription needed to look)
router.get('/stores-nearby', searchLimiter, nearbyRules, validate, getStoresNearby);

// ----- Medical store (defined before '/:id' so '/store' is never read as an order id) -----
const store = [protect, authorize('pharmacy')];
router.get('/store', ...store, getStoreOrders);
router.get('/store/:id', ...store, orderIdRule, validate, getStoreOrder);
router.post('/store/:id/quote', ...store, quoteRules, validate, sendQuote);
router.post('/store/:id/decline', ...store, declineRules, validate, declineOrder);
router.patch('/store/:id/status', ...store, storeStatusRules, validate, updateStoreOrder);

// ----- Patient -----
const patient = [protect, authorize('patient')];
// Same protection as bookings: a verified mobile number and an IP rate limit.
// Multer runs before the rules so req.body and req.file exist.
router.post('/', ...patient, requireVerified('phone'), bookingLimiter, prescriptionUpload, createOrderRules, validate, createOrder);
router.get('/mine', ...patient, getMyOrders);
router.get('/:id', ...patient, orderIdRule, validate, getMyOrder);
router.post('/:id/choose', ...patient, chooseRules, validate, chooseStore);
router.post('/:id/cancel', ...patient, patientCancelRules, validate, cancelMyOrder);

export default router;
