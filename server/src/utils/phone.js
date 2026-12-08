// Turns what people actually type into a clean 10-digit Indian mobile number.
// "+91 98765 43210", "098765-43210", "9876543210" -> "9876543210"
export const normalizePhone = (value = '') => {
  let digits = String(value).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
};

export const isValidPhone = (value) => /^[6-9]\d{9}$/.test(value);
