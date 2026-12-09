import { Pharmacy, MedicineOrder } from '../models/index.js';
import { deleteFile } from './storage.js';
import { DELIVERY_RADIUS_KM, ORDER_REQUEST_HOURS, PRESCRIPTION_KEEP_DAYS } from '../constants.js';

// Medicine delivery: which stores get a request, which quote is the "Best price",
// and the privacy clean-up of prescription photos.

const oneDecimalKm = (metres) => Math.round(metres / 100) / 10;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// What a patient may see about a store. Never documents, licence photos or the owner's details.
export const publicPharmacy = (store) => ({
  id: store._id,
  name: store.name,
  address: store.address,
  latitude: store.location.coordinates[1],
  longitude: store.location.coordinates[0],
  timings: store.timings,
  deliveryRadiusKm: store.deliveryRadiusKm,
  verifiedAt: store.isDemo ? null : store.verifiedAt, // sample data is never "verified"
  isDemo: Boolean(store.isDemo), // sample data: the app shows a "Demo" badge
});

// Verified stores that deliver to this point (each store has its own delivery distance),
// nearest first. demo: true -> only demo stores, false -> only real stores, undefined -> both.
export const storesDeliveringTo = async ({ lat, lng, demo, limit }) => {
  const query = { verificationStatus: 'verified' };
  if (demo === true) query.isDemo = true;
  if (demo === false) query.isDemo = { $ne: true };

  const stores = await Pharmacy.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] }, // [lng, lat]!
        distanceField: 'distanceMetres',
        maxDistance: Math.max(...DELIVERY_RADIUS_KM) * 1000,
        query,
        spherical: true,
      },
    },
    // Keep a store only if the patient is inside its own delivery distance
    { $match: { $expr: { $lte: ['$distanceMetres', { $multiply: ['$deliveryRadiusKm', 1000] }] } } },
    { $limit: limit },
    { $project: { name: 1, address: 1, location: 1, timings: 1, deliveryRadiusKm: 1, verifiedAt: 1, isDemo: 1, distanceMetres: 1 } },
  ]);
  return stores.map((store) => ({ ...publicPharmacy(store), distanceKm: oneDecimalKm(store.distanceMetres) }));
};

export const quoteTotal = (quote) => quote.medicinesTotal + quote.deliveryCharge;

// "Best price" = the lowest total (medicines + delivery); if equal, the faster delivery.
// Quotes that have every medicine come first, so a quote that is cheap only because
// something is missing never gets the tag ahead of a complete one.
export const bestQuotePharmacyId = (quotes) => {
  const quoted = quotes.filter((q) => q.status === 'quoted');
  const complete = quoted.filter((q) => q.allAvailable);
  const pool = complete.length ? complete : quoted;
  if (!pool.length) return null;
  const best = pool.reduce((a, b) =>
    quoteTotal(b) < quoteTotal(a) || (quoteTotal(b) === quoteTotal(a) && b.deliveryMinutes < a.deliveryMinutes) ? b : a
  );
  return String(best.pharmacy?._id || best.pharmacy);
};

// ---------- Privacy clean-up ----------

// Delete one order's prescription photo now (the sample demo image is kept)
export const deletePrescription = async (order) => {
  if (order.prescriptionDeleted) return;
  if (order.prescription && !order.prescriptionIsSample) await deleteFile(order.prescription);
  await MedicineOrder.updateOne(
    { _id: order._id },
    { $set: { prescriptionDeleted: true, prescriptionDeleteAt: new Date() }, $unset: { prescription: 1 } }
  );
};

export const prescriptionDeleteAfterDelivery = () => new Date(Date.now() + PRESCRIPTION_KEEP_DAYS * DAY_MS);

// 1) Requests that no store was chosen for within ORDER_REQUEST_HOURS are closed.
// 2) Prescription photos whose time is up are deleted.
// Runs when the server starts and then every hour.
export const cleanupMedicineOrders = async () => {
  const now = new Date();
  await MedicineOrder.updateMany(
    { status: 'requested', createdAt: { $lt: new Date(now.getTime() - ORDER_REQUEST_HOURS * HOUR_MS) } },
    {
      $set: {
        status: 'cancelled',
        cancelledBy: 'system',
        cancelReason: `No store was chosen within ${ORDER_REQUEST_HOURS} hours`,
        cancelledAt: now,
        prescriptionDeleteAt: now,
      },
    }
  );

  const due = await MedicineOrder.find({ prescriptionDeleted: false, prescriptionDeleteAt: { $lte: now } })
    .select('prescription prescriptionDeleted prescriptionIsSample')
    .limit(200)
    .lean();
  for (const order of due) await deletePrescription(order);
  return due.length;
};

export const startMedicineOrderCleanup = () => {
  const run = () => cleanupMedicineOrders().catch((error) => console.error('Medicine order clean-up failed:', error.message));
  run();
  setInterval(run, HOUR_MS).unref();
};
