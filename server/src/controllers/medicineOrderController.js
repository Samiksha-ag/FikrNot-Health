import { matchedData } from 'express-validator';
import { MedicineOrder, Pharmacy } from '../models/index.js';
import { uploadImage, deleteFile, viewUrl, SIGNED_LINK_MINUTES } from '../services/storage.js';
import {
  storesDeliveringTo,
  bestQuotePharmacyId,
  quoteTotal,
  deletePrescription,
  prescriptionDeleteAfterDelivery,
} from '../services/medicineOrders.js';
import { SAMPLE_PRESCRIPTION, autoQuoteDemoOrder } from '../services/demo.js';
import { httpError, RED_FLAG_RESPONSE } from '../utils/booking.js';
import { MAX_STORES_PER_ORDER, MAX_ACTIVE_ORDERS, ACTIVE_ORDER_STATUS, PATIENT_CAN_CANCEL } from '../constants.js';

// Medicine delivery from verified medical stores.
// - The patient's prescription goes only to the stores that got the request. Once the patient
//   picks a store, only that store can open it. It is deleted after delivery or cancellation.
// - The patient's phone number and address go only to the chosen store, after confirmation.
// - Demo and real never mix: a demo patient's request goes to demo stores only, and a real
//   patient's request goes to real stores only.
// - No AI anywhere: nobody but the store's registered pharmacist reads the prescription.

const STORE_FIELDS = 'name address location isDemo verifiedAt user';

const isChosen = (order, storeId) => String(order.chosenPharmacy?._id || order.chosenPharmacy) === String(storeId);

const quoteView = (q, bestId) => ({
  pharmacy: q.pharmacy && {
    id: q.pharmacy._id,
    name: q.pharmacy.name,
    address: q.pharmacy.address,
    isDemo: Boolean(q.pharmacy.isDemo),
    verifiedAt: q.pharmacy.isDemo ? null : q.pharmacy.verifiedAt,
  },
  distanceKm: q.distanceKm,
  status: q.status,
  ...(q.status === 'quoted' && {
    medicinesTotal: q.medicinesTotal,
    deliveryCharge: q.deliveryCharge,
    total: quoteTotal(q),
    deliveryMinutes: q.deliveryMinutes,
    allAvailable: q.allAvailable,
    note: q.note,
  }),
  declineReason: q.declineReason,
  bestPrice: Boolean(bestId) && String(q.pharmacy?._id) === bestId,
});

// Who is bringing the order and roughly when: only while it is on the way
const deliveryView = (order) =>
  order.status === 'out_for_delivery' && order.deliveryPerson?.phone
    ? { personName: order.deliveryPerson.name, personPhone: order.deliveryPerson.phone, expectedBy: order.expectedBy }
    : undefined;

const timeline = (order) => ({
  createdAt: order.createdAt,
  confirmedAt: order.confirmedAt,
  packedAt: order.packedAt,
  outForDeliveryAt: order.outForDeliveryAt,
  deliveredAt: order.deliveredAt,
  cancelledAt: order.cancelledAt,
});

// One order as the patient sees it
const patientView = (order, { withPrescription = false } = {}) => {
  const bestId = order.status === 'requested' ? bestQuotePharmacyId(order.quotes) : null;
  const chosen = order.quotes.find((q) => isChosen(order, q.pharmacy?._id));
  return {
    id: order._id,
    status: order.status,
    note: order.note,
    deliveryAddress: order.deliveryAddress,
    ...timeline(order),
    cancelledBy: order.cancelledBy,
    cancelReason: order.cancelReason,
    canCancel: PATIENT_CAN_CANCEL.includes(order.status),
    prescriptionDeleted: order.prescriptionDeleted,
    prescriptionIsSample: order.prescriptionIsSample,
    delivery: deliveryView(order),
    ...(withPrescription && {
      prescriptionUrl: order.prescriptionDeleted ? null : viewUrl(order.prescription),
      linkExpiresInMinutes: SIGNED_LINK_MINUTES,
    }),
    quotes: order.quotes.map((q) => quoteView(q, bestId)),
    // The store the patient picked, with its phone number so they can talk about the delivery
    chosen: chosen && {
      ...quoteView(chosen, null),
      phone: ACTIVE_ORDER_STATUS.includes(order.status) ? chosen.pharmacy.user?.phone : undefined,
    },
  };
};

// Where an order stands for one store
const storeStage = (order, myQuote, storeId) => {
  if (order.status === 'requested') return myQuote.status === 'waiting' ? 'new' : myQuote.status; // new | quoted | declined
  if (isChosen(order, storeId)) return order.status; // confirmed | packed | out_for_delivery | delivered | cancelled
  if (myQuote.status === 'declined') return 'declined';
  return order.chosenPharmacy ? 'not_chosen' : 'closed'; // patient chose another store / request closed
};

// The prescription is visible to a store only while it can still act on it
const storeCanSeePrescription = (order, myQuote, storeId) =>
  !order.prescriptionDeleted &&
  ((order.status === 'requested' && myQuote.status !== 'declined') ||
    (isChosen(order, storeId) && ['confirmed', 'packed', 'out_for_delivery'].includes(order.status)));

// One order as a store sees it. Never other stores' prices.
const storeView = (order, storeId, { withPrescription = false } = {}) => {
  const myQuote = order.quotes.find((q) => String(q.pharmacy?._id || q.pharmacy) === String(storeId));
  const stage = storeStage(order, myQuote, storeId);
  const shareContact = isChosen(order, storeId) && ['confirmed', 'packed', 'out_for_delivery'].includes(order.status);
  return {
    id: order._id,
    stage,
    status: order.status,
    note: order.note,
    distanceKm: myQuote.distanceKm,
    ...timeline(order),
    cancelledBy: isChosen(order, storeId) ? order.cancelledBy : undefined,
    cancelReason: isChosen(order, storeId) ? order.cancelReason : undefined,
    myQuote: {
      status: myQuote.status,
      medicinesTotal: myQuote.medicinesTotal,
      deliveryCharge: myQuote.deliveryCharge,
      deliveryMinutes: myQuote.deliveryMinutes,
      allAvailable: myQuote.allAvailable,
      note: myQuote.note,
      declineReason: myQuote.declineReason,
    },
    patient: {
      name: order.patient?.name,
      phone: shareContact ? order.patient?.phone : undefined,
    },
    deliveryAddress: shareContact ? order.deliveryAddress : undefined,
    delivery: isChosen(order, storeId) ? deliveryView(order) : undefined,
    prescriptionIsSample: order.prescriptionIsSample,
    ...(withPrescription && {
      prescriptionUrl: storeCanSeePrescription(order, myQuote, storeId) ? viewUrl(order.prescription) : null,
      linkExpiresInMinutes: SIGNED_LINK_MINUTES,
    }),
  };
};

const populateQuotes = (query) =>
  query.populate({ path: 'quotes.pharmacy', select: STORE_FIELDS, populate: { path: 'user', select: 'phone' } });

// ===================== Patient =====================

// GET /api/medicine-orders/stores-nearby?lat=..&lng=..   (public)
// "Which verified stores deliver to me?" - shown before the patient uploads anything.
export const getStoresNearby = async (req, res) => {
  const { lat, lng } = matchedData(req, { locations: ['query'] });
  const stores = await storesDeliveringTo({ lat, lng, limit: 20 });
  res.json({ stores });
};

// POST /api/medicine-orders   (patient, verified mobile; multipart with the prescription photo)
export const createOrder = async (req, res) => {
  const { deliveryAddress, latitude, longitude, note, redFlags } = matchedData(req, { locations: ['body'] });
  // Any danger sign means "go to a hospital": medicine delivery is never emergency care
  if (redFlags.length) return res.status(422).json(RED_FLAG_RESPONSE);

  const patient = req.user;
  const activeCount = await MedicineOrder.countDocuments({ patient: patient._id, status: { $in: ACTIVE_ORDER_STATUS } });
  if (activeCount >= MAX_ACTIVE_ORDERS) {
    throw httpError(409, `You can have at most ${MAX_ACTIVE_ORDERS} open medicine orders. Wait for one to finish or cancel it.`);
  }

  const stores = await storesDeliveringTo({ lat: latitude, lng: longitude, demo: Boolean(patient.isDemo), limit: MAX_STORES_PER_ORDER });
  if (!stores.length) {
    // Only demo stores here? Tell a real patient how to try the flow instead of a dead end.
    const demoOnly = !patient.isDemo && (await storesDeliveringTo({ lat: latitude, lng: longitude, demo: true, limit: 1 })).length;
    throw demoOnly
      ? httpError(403, 'Only demo stores deliver here. Use "Try demo" on the login page to test medicine orders.', { code: 'DEMO_PROVIDER' })
      : httpError(404, 'No verified medical store delivers to this location yet', { code: 'NO_STORES' });
  }

  // Demo patients never upload: the demo store account is public, so a real prescription
  // would be seen by strangers. Their orders use the sample prescription drawing instead.
  // Real patients: private upload, no public link, only short-lived signed links.
  let prescription = SAMPLE_PRESCRIPTION;
  if (!patient.isDemo) {
    try {
      prescription = await uploadImage(req.file.buffer, { folder: `fikrnot/prescriptions/${patient._id}`, isPrivate: true });
    } catch (error) {
      console.error('Prescription upload failed:', error.message);
      throw httpError(502, 'Could not upload your prescription. Please try again.');
    }
  }

  let order;
  try {
    order = await MedicineOrder.create({
      patient: patient._id,
      prescription,
      prescriptionIsSample: Boolean(patient.isDemo),
      note: note || undefined,
      deliveryAddress,
      location: { type: 'Point', coordinates: [longitude, latitude] }, // [lng, lat]!
      quotes: stores.map((s) => ({ pharmacy: s.id, distanceKm: s.distanceKm })),
      redFlagChecked: true, // the request passed the danger-sign check above
    });
  } catch (error) {
    if (!patient.isDemo) await deleteFile(prescription); // the order was not saved, so its photo must not stay behind
    throw error;
  }

  // Demo stores reply at once with sample prices (no person is behind them)
  if (patient.isDemo) await autoQuoteDemoOrder(order._id);

  res.status(201).json({ order: { id: order._id, status: order.status, storesAsked: stores.length } });
};

// GET /api/medicine-orders/mine   (patient)
export const getMyOrders = async (req, res) => {
  const orders = await populateQuotes(MedicineOrder.find({ patient: req.user._id }).sort({ createdAt: -1 }).limit(50)).lean();
  res.json({ orders: orders.map((o) => patientView(o)) });
};

// GET /api/medicine-orders/:id   (patient, own order) - with a short-lived link to the prescription
export const getMyOrder = async (req, res) => {
  const order = await populateQuotes(MedicineOrder.findOne({ _id: req.params.id, patient: req.user._id })).lean();
  if (!order) throw httpError(404, 'Order not found');
  res.json({ order: patientView(order, { withPrescription: true }) });
};

// POST /api/medicine-orders/:id/choose   body: { pharmacyId }   (patient picks a quote)
export const chooseStore = async (req, res) => {
  const { pharmacyId } = req.body;
  const store = await Pharmacy.findOne({ _id: pharmacyId, verificationStatus: 'verified' }).select('_id').lean();
  if (!store) throw httpError(409, 'This store cannot take orders right now. Please choose another quote.');

  // One atomic update: only an open request, only a store that really sent a quote
  const now = new Date();
  const result = await MedicineOrder.updateOne(
    {
      _id: req.params.id,
      patient: req.user._id,
      status: 'requested',
      quotes: { $elemMatch: { pharmacy: store._id, status: 'quoted' } },
    },
    { $set: { status: 'confirmed', chosenPharmacy: store._id, confirmedAt: now } }
  );
  if (!result.matchedCount) throw httpError(409, 'This order can no longer be confirmed with this store');
  res.json({ message: 'Order confirmed', status: 'confirmed' });
};

// POST /api/medicine-orders/:id/cancel   body: { reason? }   (patient, until the order is packed)
export const cancelMyOrder = async (req, res) => {
  const order = await MedicineOrder.findOneAndUpdate(
    { _id: req.params.id, patient: req.user._id, status: { $in: PATIENT_CAN_CANCEL } },
    {
      $set: {
        status: 'cancelled',
        cancelledBy: 'patient',
        cancelReason: req.body.reason?.trim() || undefined,
        cancelledAt: new Date(),
      },
    },
    { new: true }
  );
  if (!order) throw httpError(409, 'This order can no longer be cancelled (it is already packed, delivered or closed)');
  await deletePrescription(order); // privacy: not needed any more
  res.json({ message: 'Order cancelled', status: 'cancelled' });
};

// ===================== Medical store =====================

// The logged-in store. Acting on orders needs a verified store; viewing old ones does not.
const myStore = async (user, { mustBeVerified = false } = {}) => {
  const store = await Pharmacy.findOne({ user: user._id }).select('_id verificationStatus').lean();
  if (!store) throw httpError(404, 'Apply for verification first');
  if (mustBeVerified && store.verificationStatus !== 'verified') {
    throw httpError(403, 'Only verified stores can answer orders');
  }
  return store;
};

const populatePatient = (query) => query.populate('patient', 'name phone');

// GET /api/medicine-orders/store   (pharmacy) - every request this store received, newest first
export const getStoreOrders = async (req, res) => {
  const store = await myStore(req.user);
  const orders = await populatePatient(MedicineOrder.find({ 'quotes.pharmacy': store._id }).sort({ createdAt: -1 }).limit(100)).lean();
  res.json({ verificationStatus: store.verificationStatus, orders: orders.map((o) => storeView(o, store._id)) });
};

// GET /api/medicine-orders/store/:id   (pharmacy) - with the prescription while the store can act on it
export const getStoreOrder = async (req, res) => {
  const store = await myStore(req.user);
  const order = await populatePatient(MedicineOrder.findOne({ _id: req.params.id, 'quotes.pharmacy': store._id })).lean();
  if (!order) throw httpError(404, 'Order not found');
  res.json({ order: storeView(order, store._id, { withPrescription: true }) });
};

// POST /api/medicine-orders/store/:id/quote   (pharmacy) - send or change a quote while the patient decides
export const sendQuote = async (req, res) => {
  const store = await myStore(req.user, { mustBeVerified: true });
  const { medicinesTotal, deliveryCharge, deliveryMinutes, allAvailable, note } = req.body;

  const result = await MedicineOrder.updateOne(
    {
      _id: req.params.id,
      status: 'requested',
      prescriptionDeleted: false,
      quotes: { $elemMatch: { pharmacy: store._id, status: { $in: ['waiting', 'quoted'] } } },
    },
    {
      $set: {
        'quotes.$.status': 'quoted',
        'quotes.$.medicinesTotal': medicinesTotal,
        'quotes.$.deliveryCharge': deliveryCharge,
        'quotes.$.deliveryMinutes': deliveryMinutes,
        'quotes.$.allAvailable': allAvailable,
        'quotes.$.note': note?.trim() || undefined,
        'quotes.$.pharmacistChecked': true, // the validator only lets a quote through with this confirmed
        'quotes.$.respondedAt': new Date(),
      },
      $unset: { 'quotes.$.declineReason': 1 },
    }
  );
  if (!result.matchedCount) throw httpError(409, 'This request is closed or you have already declined it');
  res.json({ message: 'Quote sent' });
};

// POST /api/medicine-orders/store/:id/decline   body: { reason }   (pharmacy)
export const declineOrder = async (req, res) => {
  const store = await myStore(req.user, { mustBeVerified: true });
  const result = await MedicineOrder.updateOne(
    {
      _id: req.params.id,
      status: 'requested',
      quotes: { $elemMatch: { pharmacy: store._id, status: { $in: ['waiting', 'quoted'] } } },
    },
    {
      $set: { 'quotes.$.status': 'declined', 'quotes.$.declineReason': req.body.reason, 'quotes.$.respondedAt': new Date() },
      $unset: {
        'quotes.$.medicinesTotal': 1,
        'quotes.$.deliveryCharge': 1,
        'quotes.$.deliveryMinutes': 1,
        'quotes.$.note': 1,
        'quotes.$.pharmacistChecked': 1,
      },
    }
  );
  if (!result.matchedCount) throw httpError(409, 'This request is already closed');
  res.json({ message: 'Declined' });
};

// The chosen store moves the order forward one step at a time, or cancels it with a reason
const STORE_STEPS = {
  packed: { from: ['confirmed'], set: 'packedAt' },
  out_for_delivery: { from: ['packed'], set: 'outForDeliveryAt' },
  delivered: { from: ['out_for_delivery'], set: 'deliveredAt' },
  cancel: { from: ['confirmed', 'packed'], set: 'cancelledAt' },
};

// PATCH /api/medicine-orders/store/:id/status   body: { action, reason? }   (pharmacy)
export const updateStoreOrder = async (req, res) => {
  const store = await myStore(req.user, { mustBeVerified: true });
  const { action, reason } = req.body;
  const step = STORE_STEPS[action];
  const now = new Date();

  const update = { [step.set]: now, status: action === 'cancel' ? 'cancelled' : action };
  if (action === 'cancel') Object.assign(update, { cancelledBy: 'pharmacy', cancelReason: reason.trim() });
  if (action === 'delivered') update.prescriptionDeleteAt = prescriptionDeleteAfterDelivery();
  if (action === 'out_for_delivery') {
    const { deliveryPersonName, deliveryPersonPhone, etaMinutes } = req.body; // checked by storeStatusRules
    update.deliveryPerson = { name: deliveryPersonName, phone: deliveryPersonPhone };
    update.expectedBy = new Date(now.getTime() + etaMinutes * 60 * 1000);
  }

  const order = await MedicineOrder.findOneAndUpdate(
    { _id: req.params.id, chosenPharmacy: store._id, status: { $in: step.from } },
    { $set: update },
    { new: true }
  );
  if (!order) throw httpError(409, `This order cannot be marked "${action.replaceAll('_', ' ')}" now`);
  if (action === 'cancel') await deletePrescription(order);
  res.json({ message: 'Updated', status: order.status });
};
