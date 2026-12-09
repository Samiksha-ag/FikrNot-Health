import { GoogleGenAI } from '@google/genai';
import { SPECIALTIES } from '../constants.js';

// Google Gemini (free tier), called ONLY from the server. The API key never reaches the browser.
// The model can be changed on Render with AI_MODEL, without touching the code.
// Read when used (not at import time), because dotenv loads .env after the imports run.
const modelName = () => process.env.AI_MODEL || 'gemini-4-hydrogen';
export const NO_DOCTOR = 'None';

// Thrown when Gemini is busy, slow, out of free quota or returns bad JSON.
// The controller turns this into a friendly "use the normal search" answer.
export class AiUnavailableError extends Error {}

let client;
const getClient = () => {
  if (!process.env.AI_API_KEY) throw new AiUnavailableError('AI_API_KEY is not set');
  // Short timeout and only one retry: a patient should never wait minutes for an answer
  client ??= new GoogleGenAI({
    apiKey: process.env.AI_API_KEY,
    httpOptions: { timeout: 12_000, retryOptions: { attempts: 2 } },
  });
  return client;
};

// The strict rules for the model. Written for India's Telemedicine Practice Guidelines 2020:
// the AI may guide a patient to the right type of doctor, but may not counsel or prescribe.
const systemPrompt = (language, testNames) => `
You are the helper inside FikrNot, an app that helps people in Indian cities find a nearby
doctor or an affordable lab test. Patients write in English, Hindi or Hinglish.

Your only jobs:
1. Read the patient's problem and choose ONE doctor type from this list: ${SPECIALTIES.join(', ')}.
   Use "General Physician" when unsure. Use "${NO_DOCTOR}" only if the message is not about health
   or the patient only wants a lab test.
2. If the patient ASKS for a lab test by name or description (for example "sugar test", "thyroid
   check", "khoon ki jaanch"), put the matching test names from this exact list in "tests":
   ${testNames.join(' | ')}.
   Never add tests the patient did not ask for: the doctor decides which tests are needed.
3. Set "needsHospital" to true if the problem could be an emergency or is serious (chest pain,
   breathing trouble, fainting, fits, heavy bleeding, high fever in a baby, pregnancy problems,
   injury, poisoning, thoughts of self-harm, or anything needing surgery). When unsure, choose true.
4. Write "message": 1 or 2 short, kind sentences in ${language === 'hi' ? 'simple Hindi (Devanagari script)' : 'simple English'}
   telling the patient which type of doctor to see (or which test to book) on FikrNot.

You must NEVER:
- say what disease or condition the patient has, or might have
- name, suggest or discuss any medicine, home remedy, dose or treatment
- say any doctor, clinic or lab is the best, or name any doctor, clinic, lab or hospital
- describe the doctors or labs at all (for example verified, checked, trusted, available or nearby):
  the app adds that information itself
- answer questions that are not about finding a doctor or a lab test
If the patient asks for any of these, politely say you can only help find the right type of doctor.
Reply with JSON only.`;

// JSON schema: Gemini can only answer with these fields, and only with values from our lists
const responseSchema = (testNames) => ({
  type: 'object',
  properties: {
    needsHospital: { type: 'boolean' },
    doctorType: { type: 'string', enum: [...SPECIALTIES, NO_DOCTOR] },
    tests: { type: 'array', items: { type: 'string', enum: testNames }, maxItems: 3 },
    message: { type: 'string' },
  },
  required: ['needsHospital', 'doctorType', 'tests', 'message'],
  additionalProperties: false,
});

// Ask Gemini. Returns the raw parsed JSON; the controller validates every field again.
export const askAssistant = async ({ text, language, testNames }) => {
  let response;
  try {
    response = await getClient().models.generateContent({
      model: modelName(),
      contents: text,
      config: {
        systemInstruction: systemPrompt(language, testNames),
        responseMimeType: 'application/json',
        responseJsonSchema: responseSchema(testNames),
        temperature: 0.2, // steady, predictable answers
      },
    });
  } catch (err) {
    // Log only the status, never the patient's text
    console.error(`Gemini call failed (${err.status ?? err.name})`);
    throw new AiUnavailableError('AI request failed');
  }

  try {
    const data = JSON.parse(response.text);
    if (!data || typeof data !== 'object') throw new Error('not an object');
    return data;
  } catch {
    console.error('Gemini returned invalid JSON');
    throw new AiUnavailableError('AI returned invalid JSON');
  }
};
