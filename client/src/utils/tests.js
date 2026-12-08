// Helpers for showing lab tests from our catalog.

// Hindi script letters (Unicode block U+0900 to U+097F)
const isDevanagari = (text) => /[\u0900-\u097F]/.test(text);

// The Hindi name of a test (first alias written in Hindi), shown next to the English name
export const hindiNameOf = (test) => test.aliases?.find(isDevanagari) || null;

// Does the test match what the user typed? Checks the name and every alias (Hindi, Hinglish, common names)
export const matchesTest = (test, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return test.name.toLowerCase().includes(q) || (test.aliases || []).some((alias) => alias.toLowerCase().includes(q));
};

// "6 hours", "1 day", "3 days" (t = translate function)
export const reportTimeLabel = (hours, t) => {
  if (hours < 24 || hours % 24 !== 0) return t('labPrices.hours', { count: hours });
  return hours === 24 ? t('labPrices.oneDay') : t('labPrices.days', { count: hours / 24 });
};
