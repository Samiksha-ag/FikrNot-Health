// Hide most of a phone number / email in messages and logs
// 9876543210 -> ******3210      asha.verma@gmail.com -> as***@gmail.com

export const maskPhone = (phone = '') => `******${String(phone).slice(-4)}`;

export const maskEmail = (email = '') => {
  const [name, domain] = String(email).split('@');
  if (!domain) return '***';
  return `${name.slice(0, 2)}***@${domain}`;
};
