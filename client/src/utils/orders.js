// Small helpers for medicine orders, shared by the patient and medical store pages.

// Rupees, e.g. ₹1,250
export const rupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

// "45 min" / "2 hours" / "Within a day"
export const deliveryTimeLabel = (minutes, t) => {
  if (minutes < 60) return t('medicines.time.minutes', { count: minutes });
  if (minutes < 1440) return t(minutes === 60 ? 'medicines.time.hour' : 'medicines.time.hours', { count: +(minutes / 60).toFixed(1) });
  return t('medicines.time.day');
};

// The patient's badge: once a price has come in, the next step is choosing a store
export const patientBadge = (order) =>
  order.status === 'requested' && order.quotes?.some((q) => q.status === 'quoted') ? 'choose' : order.status;
