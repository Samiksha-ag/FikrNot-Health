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
