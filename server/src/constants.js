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

// Complaints: open until an admin resolves (action taken) or dismisses (no action needed) them
export const COMPLAINT_STATUS = ['open', 'resolved', 'dismissed'];

// What a patient can complain about. Ids only; the text lives in the client translations.
export const COMPLAINT_CATEGORIES = [
  'not_genuine', // different person, fake clinic/lab, not really qualified
  'unsafe', // unsafe or unhygienic care
  'harassment', // harassment or misconduct
  'overcharged', // asked for more money than shown on FikrNot
  'rude', // rude or disrespectful
  'no_show', // closed / did not turn up
  'privacy', // shared my details
  'other',
];

// Admins see these first: they can mean the provider should be suspended
export const URGENT_COMPLAINT_CATEGORIES = ['not_genuine', 'unsafe', 'harassment'];

// Ratings: the four things a patient scores (1-5 stars). Never "was I cured".
export const REVIEW_SCORES = ['behaviour', 'waitTime', 'explanation', 'feeFairness'];
export const REVIEW_WINDOW_DAYS = 30; // a visit can be rated up to 30 days after its date

// App feedback: about FikrNot itself (not about a doctor; that is a rating or a complaint).
// Giving feedback is always optional, and only the 1-5 rating is required in the form.
export const FEEDBACK_TYPES = ['suggestion', 'problem', 'praise', 'other'];
export const FEEDBACK_STATUS = ['new', 'read'];
export const MAX_FEATURED_FEEDBACK = 6; // shown on the home page, chosen by an admin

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
  'feature_feedback',
  'unfeature_feedback',
];

export const AUDIT_TARGET_TYPES = ['DoctorProfile', 'Lab', 'Complaint', 'User', 'Feedback'];

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Danger signs checked before every booking (and before the AI on Day 5).
// If any is ticked, booking is blocked and the patient is told to call 108 / go to a hospital.
// PLACEHOLDER LIST: must be reviewed and approved by a real doctor before launch.
// Ids only here; the patient-facing text (English + Hindi) lives in the client translations.
export const RED_FLAGS = [
  'chest_pain',
  'breathing',
  'unconscious',
  'stroke_signs',
  'heavy_bleeding',
  'seizure',
  'fever_danger',
  'severe_injury',
  'pregnancy_danger',
  'severe_dehydration',
  'self_harm',
];

// Booking rules
export const BOOKING_DAYS_AHEAD = 14; // a patient can book today + the next 13 days
export const MAX_ACTIVE_BOOKINGS = 3; // requested/accepted visits a patient can have at once

// Search
export const SEARCH_RADIUS_KM = [2, 5, 10, 25, 50];
export const MAX_SEARCH_RESULTS = 50;
