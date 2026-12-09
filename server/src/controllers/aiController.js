import { matchedData } from 'express-validator';
import { TestCatalog } from '../models/index.js';
import { SPECIALTIES } from '../constants.js';
import { askAssistant, AiUnavailableError, NO_DOCTOR } from '../services/ai.js';
import { findNearbyDoctors, findNearbyLabs, publicTest } from '../services/search.js';
import { hasRedFlagWords, maskPersonalInfo, isUnsafeMessage } from '../utils/aiSafety.js';

// Every patient-facing sentence the server writes, in English and Hindi
const TEXT = {
  en: {
    emergency: 'This may be an emergency. Please call 108 or go to the nearest hospital now. Do not wait for an appointment.',
    unavailable: 'The assistant is not available right now. You can still find the nearest doctor or the cheapest lab below.',
    offTopic: 'I can only help you choose the right type of doctor or book a lab test. Please tell me your health problem in a few words.',
    doctor: (type) => `Please see a ${type}.`,
    tests: 'Here are the tests you asked for.',
    // Added by the server after the search, so 'verified' is only ever said about real, checked providers
    results: {
      real: 'The doctors and labs below were checked by the FikrNot team.',
      demo: 'The doctors and labs below are sample profiles marked Demo. They are not real and were not verified.',
      mixed: 'Profiles marked Demo below are sample data. They are not real and were not verified.',
    },
    disclaimer:
      'This is not medical advice. The assistant only helps you choose a type of doctor or a lab test. Only a doctor can tell what illness you have or prescribe medicines.',
  },
  hi: {
    emergency: 'यह इमरजेंसी हो सकती है। अभी 108 पर कॉल करें या सबसे पास के अस्पताल जाएँ। अपॉइंटमेंट का इंतज़ार न करें।',
    unavailable: 'सहायक अभी उपलब्ध नहीं है। आप नीचे सबसे पास का डॉक्टर या सबसे सस्ती लैब ढूँढ सकते हैं।',
    offTopic: 'मैं सिर्फ़ सही प्रकार का डॉक्टर चुनने या लैब टेस्ट बुक करने में मदद कर सकता हूँ। कृपया अपनी तकलीफ़ कुछ शब्दों में लिखें।',
    doctor: (type) => `कृपया ${type} को दिखाएँ।`,
    tests: 'आपके माँगे गए टेस्ट नीचे हैं।',
    results: {
      real: 'नीचे दिए डॉक्टर और लैब की जाँच FikrNot टीम ने की है।',
      demo: 'नीचे दिए डॉक्टर और लैब "Demo" सैंपल प्रोफ़ाइल हैं। ये असली नहीं हैं और इनकी जाँच नहीं हुई है।',
      mixed: 'नीचे "Demo" लिखी प्रोफ़ाइल सैंपल डेटा हैं। ये असली नहीं हैं और इनकी जाँच नहीं हुई है।',
    },
    disclaimer:
      'यह डॉक्टरी सलाह नहीं है। सहायक सिर्फ़ डॉक्टर का प्रकार या लैब टेस्ट चुनने में मदद करता है। बीमारी बताना और दवा लिखना सिर्फ़ डॉक्टर का काम है।',
  },
};

// The model must not describe providers (the server does that from real data)
// ("checked" / "जाँच" are left out: "get your sugar checked" is a normal answer)
const CLAIMS_ABOUT_PROVIDERS = /verif|trusted|वेरिफ|सत्यापित|भरोसेमंद/i;

// Which results note fits: all real, all demo, or a mix
const resultsKind = (providers) => {
  if (!providers.length) return null;
  const demo = providers.filter((p) => p.isDemo).length;
  if (demo === 0) return 'real';
  return demo === providers.length ? 'demo' : 'mixed';
};

const MAX_DOCTORS = 5;
const MAX_LABS_PER_TEST = 3;
const RADIUS_STEPS_KM = [10, 25]; // look nearby first, then a little wider

// The test catalog rarely changes, so it is kept in memory for 10 minutes
const CATALOG_TTL_MS = 10 * 60 * 1000;
let catalogCache = { tests: [], loadedAt: 0 };
const getCatalog = async () => {
  if (Date.now() - catalogCache.loadedAt > CATALOG_TTL_MS || !catalogCache.tests.length) {
    catalogCache = { tests: await TestCatalog.find().sort({ name: 1 }).lean(), loadedAt: Date.now() };
  }
  return catalogCache.tests;
};

// Run a nearby search at 10 km, and at 25 km only if nothing was found
const searchWider = async (find) => {
  for (const radiusKm of RADIUS_STEPS_KM) {
    const results = await find(radiusKm);
    if (results.length) return results;
  }
  return [];
};

// POST /api/ai/assist   (patient with a verified mobile number)
// 1) red flags in code  2) Gemini with a strict prompt + JSON schema  3) validate its answer
// 4) real verified doctors/labs from MongoDB  5) add the "not medical advice" disclaimer
export const assist = async (req, res) => {
  const { text, redFlags, lat, lng, language = req.user.preferredLanguage || 'en' } = matchedData(req, { locations: ['body'] });
  const t = TEXT[language] || TEXT.en;
  const emergency = () => res.json({ kind: 'emergency', code: 'RED_FLAG', message: t.emergency, disclaimer: t.disclaimer });

  // Step 1: danger signs (ticked or written) -> hospital. The AI is never called.
  if (redFlags.length || hasRedFlagWords(text)) return emergency();

  // Step 2: ask Gemini, with personal details removed from the text
  const catalog = await getCatalog();
  let answer;
  try {
    answer = await askAssistant({ text: maskPersonalInfo(text), language, testNames: catalog.map((test) => test.name) });
  } catch (err) {
    if (err instanceof AiUnavailableError) return res.json({ kind: 'unavailable', message: t.unavailable, disclaimer: t.disclaimer });
    throw err;
  }

  // Step 3: never trust the AI's answer as it is. Check every field against our own lists.
  if (answer.needsHospital === true) return emergency();

  let doctorType = null;
  if (SPECIALTIES.includes(answer.doctorType)) doctorType = answer.doctorType;
  else if (answer.doctorType !== NO_DOCTOR) doctorType = 'General Physician'; // unknown value -> safe default

  const testByName = new Map(catalog.map((test) => [test.name, test]));
  const askedTests = Array.isArray(answer.tests) ? answer.tests : [];
  const tests = [...new Set(askedTests)].map((name) => testByName.get(name)).filter(Boolean).slice(0, 3);

  if (!doctorType && !tests.length) {
    return res.json({ kind: 'off_topic', message: t.offTopic, disclaimer: t.disclaimer });
  }

  // The AI's own sentence is shown only if it passes the medicine / diagnosis filter
  const aiMessage = typeof answer.message === 'string' ? answer.message.trim().slice(0, 400) : '';
  const usable = aiMessage && !isUnsafeMessage(aiMessage) && !CLAIMS_ABOUT_PROVIDERS.test(aiMessage);
  const guidance = usable ? aiMessage : doctorType ? t.doctor(doctorType) : t.tests;

  // Step 4: real, verified providers from our database (only when we know where the patient is)
  const hasLocation = typeof lat === 'number' && typeof lng === 'number';
  const doctors =
    hasLocation && doctorType
      ? await searchWider((radiusKm) => findNearbyDoctors({ lat, lng, radiusKm, specialty: doctorType, limit: MAX_DOCTORS }))
      : [];
  const testResults = await Promise.all(
    tests.map(async (test) => ({
      ...publicTest(test),
      labs: hasLocation
        ? await searchWider((radiusKm) => findNearbyLabs({ testId: test._id, lat, lng, radiusKm, limit: MAX_LABS_PER_TEST }))
        : [],
    }))
  );

  // Say honestly what the results are: checked providers, or sample (Demo) profiles
  const found = resultsKind([...doctors, ...testResults.flatMap((test) => test.labs)]);
  const message = found ? `${guidance} ${t.results[found]}` : guidance;

  // Step 5: the disclaimer goes with every answer
  res.json({ kind: 'result', message, doctorType, doctors, tests: testResults, hasLocation, disclaimer: t.disclaimer });
};
