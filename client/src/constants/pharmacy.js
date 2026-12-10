// Same rules as server/src/constants.js and server/src/validators/pharmacyValidators.js.

export const MAX_STORE_PHOTOS = 4;

// How far a store delivers (km)
export const DELIVERY_RADIUS_KM = [1, 2, 3, 5, 8, 10];

// Delivery time choices a store can quote (minutes)
export const DELIVERY_MINUTES = [30, 45, 60, 90, 120, 180, 240, 360, 720, 1440];
// "Reaches in about ..." when the store sends the order out (same list as the server)
export const DELIVERY_ETA_MINUTES = [15, 30, 45, 60, 90, 120, 180];

export const MAX_MEDICINES_TOTAL = 100000;
export const MAX_DELIVERY_CHARGE = 500;

// Why a store says no (text in translations: pharmacyOrders.decline.reasons.<id>)
export const DECLINE_REASONS = [
  'unclear_prescription',
  'invalid_prescription',
  'restricted_medicine',
  'not_in_stock',
  'other',
];

// The steps a confirmed order goes through
export const ORDER_STEPS = ['confirmed', 'packed', 'out_for_delivery', 'delivered'];

// Open orders: the patient sees these first, and the page refreshes itself while one is open
export const ACTIVE_ORDER_STATUS = ['requested', 'confirmed', 'packed', 'out_for_delivery'];

// The chosen store moves an order forward one step at a time
export const NEXT_STORE_STEP = { confirmed: 'packed', packed: 'out_for_delivery', out_for_delivery: 'delivered' };

// Where an admin can look up a pharmacist (each State Pharmacy Council keeps its own register)
export const PHARMACY_COUNCIL_URL = 'https://www.pci.nic.in/';
