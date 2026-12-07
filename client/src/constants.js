// Roles a person can choose at signup (admin is never offered here)
export const SIGNUP_ROLES = [
  { value: 'patient', en: 'Patient', hi: 'मरीज़', icon: '🧑' },
  { value: 'doctor', en: 'Doctor', hi: 'डॉक्टर', icon: '🩺' },
  { value: 'lab', en: 'Lab', hi: 'लैब', icon: '🧪' },
];

export const ROLE_LABELS = {
  patient: { en: 'Patient', hi: 'मरीज़' },
  doctor: { en: 'Doctor', hi: 'डॉक्टर' },
  lab: { en: 'Lab', hi: 'लैब' },
  admin: { en: 'Admin', hi: 'एडमिन' },
};

export const LANGUAGE_OPTIONS = [
  { value: 'hi', label: 'हिंदी' },
  { value: 'en', label: 'English' },
];
