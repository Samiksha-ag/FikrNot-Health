// Shared lists used by models, validators and (later) the AI assistant.
// Keeping them in one place means the database and the AI can never disagree.

export const ROLES = ['patient', 'doctor', 'lab', 'admin'];

export const LANGUAGES = ['en', 'hi'];

export const GENDERS = ['male', 'female', 'other'];

// Basic-healthcare doctor types only. The AI's "doctorType" must be one of these.
export const SPECIALTIES = [
  'General Physician',
  'Pediatrician',
  'Dermatologist',
  'ENT Specialist',
  'Gynecologist',
  'Dentist',
];

// Languages a doctor can speak with patients (shown as filters on Day 3)
export const DOCTOR_LANGUAGES = [
  'Hindi',
  'English',
  'Urdu',
  'Bengali',
  'Punjabi',
  'Marathi',
  'Gujarati',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Odia',
  'Bhojpuri',
];

// State Medical Councils where a doctor can be registered (checked on the NMC Indian Medical Register)
export const STATE_COUNCILS = [
  'Andhra Pradesh Medical Council',
  'Arunachal Pradesh Medical Council',
  'Assam Medical Council',
  'Bihar Medical Council',
  'Chhattisgarh Medical Council',
  'Delhi Medical Council',
  'Goa Medical Council',
  'Gujarat Medical Council',
  'Haryana Medical Council',
  'Himachal Pradesh Medical Council',
  'Jammu & Kashmir Medical Council',
  'Jharkhand Medical Council',
  'Karnataka Medical Council',
  'Travancore Cochin Medical Council (Kerala)',
  'Madhya Pradesh Medical Council',
  'Maharashtra Medical Council',
  'Manipur Medical Council',
  'Meghalaya Medical Council',
  'Mizoram Medical Council',
  'Nagaland Medical Council',
  'Odisha Council of Medical Registration',
  'Punjab Medical Council',
  'Rajasthan Medical Council',
  'Sikkim Medical Council',
  'Tamil Nadu Medical Council',
  'Telangana State Medical Council',
  'Tripura State Medical Council',
  'Uttar Pradesh Medical Council',
  'Uttarakhand Medical Council',
  'West Bengal Medical Council',
  'National Medical Commission (formerly MCI)',
];

// Where admins check a doctor's registration
export const NMC_REGISTER_URL = 'https://www.nmc.org.in/information-desk/indian-medical-register/';

export const VERIFICATION_STATUS = ['pending', 'verified', 'rejected', 'suspended'];

export const APPOINTMENT_TYPES = ['doctor', 'lab'];

export const APPOINTMENT_STATUS = ['requested', 'accepted', 'completed', 'cancelled'];

export const COMPLAINT_STATUS = ['open', 'in_review', 'resolved', 'dismissed'];

export const TEST_CATEGORIES = [
  'Blood',
  'Diabetes',
  'Thyroid',
  'Heart',
  'Liver',
  'Kidney',
  'Urine',
  'Vitamin',
  'Other',
];

export const AUDIT_ACTIONS = [
  'approve',
  'reject',
  'suspend',
  'reinstate',
  'resolve_complaint',
  'dismiss_complaint',
];

export const AUDIT_TARGET_TYPES = ['DoctorProfile', 'Lab', 'Complaint', 'User'];

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
