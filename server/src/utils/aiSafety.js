// Safety checks around the AI assistant. All of these run in plain code, so they work
// the same every time and never depend on what the AI decides.

// 1) Danger words in the patient's own text (English, Roman Hindi, Hindi).
// If any matches, the AI is NOT called and the patient is sent to 108 / a hospital.
// PLACEHOLDER LIST: must be reviewed and extended by a real doctor before launch.
// Phrases (not single words) are used where a word alone is common in safe requests,
// e.g. "khoon" also appears in "khoon ki jaanch" (blood test).
export const RED_FLAG_KEYWORDS = [
  // Chest pain / heart
  'chest pain', 'pain in chest', 'heart attack', 'seene me dard', 'seene mein dard', 'chhati me dard',
  'chhati mein dard', 'सीने में दर्द', 'छाती में दर्द', 'दिल का दौरा',
  // Breathing
  'cannot breathe', "can't breathe", 'cant breathe', 'difficulty breathing', 'shortness of breath',
  'short of breath', 'breathless', 'saans nahi', 'saans lene me', 'saans lene mein', 'saans phool',
  'सांस नहीं', 'सांस लेने में', 'साँस नहीं', 'साँस लेने में', 'सांस फूल', 'साँस फूल',
  // Unconscious / fits / stroke
  'unconscious', 'fainted', 'not waking', 'behosh', 'बेहोश', 'seizure', 'convulsion', 'fits', 'mirgi',
  'daura pad', 'दौरा पड़', 'मिर्गी', 'stroke', 'paralysis', 'lakwa', 'लकवा', 'face drooping',
  'slurred speech', 'muh tedha', 'मुंह टेढ़ा',
  // Bleeding
  'heavy bleeding', 'bleeding a lot', 'vomiting blood', 'blood in vomit', 'coughing blood',
  'khoon beh', 'bahut khoon', 'khoon ki ulti', 'खून बह', 'बहुत खून', 'खून की उल्टी',
  // Poison, bites, injury, burns
  'swallowed poison', 'drank poison', 'ate poison', 'zeher kha', 'zeher pi', 'jahar kha', 'ज़हर खा', 'जहर खा', 'snake bite', 'saanp ne kaata', 'सांप ने काटा',
  'accident', 'durghatna', 'दुर्घटना', 'head injury', 'sir pe chot', 'सिर पर चोट', 'badly burnt',
  'jal gaya', 'जल गया', 'जल गई',
  // Self-harm
  'suicide', 'kill myself', 'end my life', 'want to die', 'khudkushi', 'atmahatya', 'marna chahta',
  'marna chahti', 'आत्महत्या', 'खुदकुशी', 'मरना चाहता', 'मरना चाहती',
  // Pregnancy danger signs
  'pregnant and bleeding', 'bleeding in pregnancy', 'pregnancy me khoon', 'गर्भ में खून',
];

const normalise = (text) => String(text).toLowerCase().replace(/\s+/g, ' ');

const escapeRegex = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// English / Roman Hindi words must match as whole words (so 'fits' does not match 'benefits').
// Hindi (Devanagari) phrases are matched as they are.
const RED_FLAG_PATTERNS = RED_FLAG_KEYWORDS.map((word) =>
  /^[\x20-\x7e]+$/.test(word) ? new RegExp(`\\b${escapeRegex(word)}\\b`) : new RegExp(escapeRegex(word))
);

export const hasRedFlagWords = (text) => {
  const clean = normalise(text);
  return RED_FLAG_PATTERNS.some((pattern) => pattern.test(clean));
};

// 2) Personal details are removed before the text leaves our server.
// The AI only needs the symptoms, never a phone number, email or ID number.
export const maskPersonalInfo = (text) =>
  String(text)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g, '[phone]') // Indian mobile numbers
    .replace(/\d(?:[\s-]?\d){5,}/g, '[number]'); // Aadhaar and any other long number

// 3) The AI's message must never name a medicine, a dose or a diagnosis.
// The JSON schema already limits doctorType and tests; this catches the free-text message.
const UNSAFE_MESSAGE = new RegExp(
  [
    // Medicine words (English, Roman Hindi, Hindi)
    'medicine', 'medication', 'tablet', 'capsule', 'syrup', 'injection', 'ointment', 'cream', 'antibiotic',
    'painkiller', 'dose', 'dosage', 'prescri', 'dawa', 'dawai', 'goli', 'दवा', 'दवाई', 'गोली', 'इंजेक्शन',
    // Common medicine names
    'paracetamol', 'crocin', 'dolo', 'calpol', 'ibuprofen', 'combiflam', 'aspirin', 'disprin', 'azithro',
    'amoxi', 'cipro', 'metformin', 'cetirizine', 'pantoprazole', 'omeprazole', 'metronidazole', 'ofloxacin',
    'pan ?40', 'pan ?d',
    // Home remedies and "give / drink this" advice (also treatment, which the AI may not give)
    '\\bors\\b', 'ओआरएस', 'घोल', 'home remed', 'gharelu', 'घरेलू', 'nuskh', 'नुस्ख', 'kadha', 'काढ़',
    'haldi', 'हल्दी', 'garg', 'गरारे', 'steam', 'भाप', '\\bdrink', 'pila(o|ye|yen|en|na)\\b', 'पिला',
    // Doses like "500 mg", "2 times a day"
    '\\d+ ?(mg|ml|mcg|g)\\b', 'times a day', 'din me \\d', 'बार रोज',
    // Diagnosis or "best doctor" claims
    'you have', 'you are suffering', 'diagnos', 'aapko .{0,30}(hai|ho gaya)', 'आपको .{0,30}(है|हो गया)',
    '\\bbest\\b', 'sabse accha', 'सबसे अच्छ',
  ].join('|'),
  'i'
);

export const isUnsafeMessage = (message) => UNSAFE_MESSAGE.test(String(message));
