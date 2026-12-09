import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SPECIALTIES } from '../constants.js';

// Google Gemini (free tier), called ONLY from the server. The API key never reaches the browser.
// The models can be changed on Render with AI_MODEL / AI_FALLBACK_MODEL, without touching the code.
// Read when used (not at import time), because dotenv loads .env after the imports run.
const modelName = () => process.env.AI_MODEL || 'gemini-4-hydrogen';
// Small, fast models used (in this order) when the main one is busy (503), out of free quota (429)
// or fails. Comma-separated list; AI_FALLBACK_MODEL=off switches the fallback off.
const fallbackModelNames = () =>
  (process.env.AI_FALLBACK_MODEL ?? 'gemini-flash-lite-latest,gemini-3.5-flash-lite')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name && name !== 'off' && name !== modelName());
export const NO_DOCTOR = 'None';

// Time limits: the main model gets 8 s, each fallback 5 s. A normal answer takes 1-5 s.
// They are enforced HERE with an AbortSignal, not sent to Google: Google refuses any request
// whose deadline is under 10 s ("Manually set deadline 5s is too short").
const MAIN_TIMEOUT_MS = 8_000;
const FALLBACK_TIMEOUT_MS = 5_000;

// Short reason for the server log, e.g. "429 You exceeded your current quota". Google's error
// messages describe the request settings, not the patient's text.
const errorReason = (err) => {
  const text = String(err?.message || '');
  const googleMessage = text.match(/"message"\s*:\s*"([^"]*)/)?.[1] || text;
  return `${err?.status ?? err?.name ?? 'error'} ${googleMessage.replace(/\s+/g, ' ').slice(0, 160)}`;
};

// Circuit breaker: when the main model is busy (503), out of quota (429) or too slow, skip it for
// 2 minutes and go straight to the fallback, instead of making every patient wait for it to fail
const BUSY_PAUSE_MS = 2 * 60 * 1000;
let mainBusyUntil = 0;
const isBusyError = (err) =>
  [429, 500, 503, 504].includes(err?.status) || /timeout|abort/i.test(`${err?.name} ${err?.message}`);

// Thrown when Gemini is busy, slow, out of free quota or returns bad JSON.
// The controller turns this into a friendly "use the normal search" answer.
export class AiUnavailableError extends Error {}

let client;
const getClient = () => {
  if (!process.env.AI_API_KEY) throw new AiUnavailableError('AI_API_KEY is not set');
  // No automatic retries: we move to the fallback model instead, which is faster
  client ??= new GoogleGenAI({ apiKey: process.env.AI_API_KEY, httpOptions: { retryOptions: { attempts: 1 } } });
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
- name, suggest or discuss any medicine, home remedy, ORS, drink, food, dose or treatment
- say any doctor, clinic or lab is the best or good, or name any doctor, clinic, lab or hospital
- describe the doctors or labs at all (for example verified, checked, trusted, available or nearby):
  the app adds that information itself
- answer questions that are not about finding a doctor or a lab test
If the patient asks for any of these, politely say you can only help find the right type of doctor.
Reply with JSON only, in exactly this shape:
{"needsHospital": true or false, "doctorType": "<one type from the list>", "tests": ["<test name>"], "message": "<text>"}`;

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

// The main model "thinks" before answering by default, which is slow. Our task is simple, so we
// ask it for a LOW thinking level. The small fallback models don't need this setting.
// A model that rejects our settings (400) is asked again with the plainest request: JSON only,
// no schema and no thinking setting. If that works, the model is remembered as "plain only".
// The controller still checks every field of the answer.
const plainOnly = new Set();

const callModel = async (model, timeout, { text, language, testNames }, { lowThinking }) => {
  const plain = {
    systemInstruction: systemPrompt(language, testNames),
    responseMimeType: 'application/json',
    temperature: 0.2, // steady, predictable answers
    // One time budget for this model (also covers the plain retry). Client-side only.
    abortSignal: AbortSignal.timeout(timeout),
  };
  const full = {
    ...plain,
    responseJsonSchema: responseSchema(testNames),
    ...(lowThinking && { thinkingConfig: { thinkingLevel: 'LOW' } }),
  };
  const ask = (config) => getClient().models.generateContent({ model, contents: text, config });

  if (plainOnly.has(model)) return ask(plain);
  try {
    return await ask(full);
  } catch (err) {
    if (err?.status !== 400) throw err;
    console.error(`Gemini ${model} rejected our settings (${errorReason(err)}), trying a plain request`);
    const response = await ask(plain);
    plainOnly.add(model);
    return response;
  }
};

// An answer with the wrong shape is thrown away (the next model is tried). This matters most for
// a plain request without the schema: e.g. a missing needsHospital must never count as "safe".
const parseAnswer = (response) => {
  const data = JSON.parse(response.text);
  const ok =
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    typeof data.needsHospital === 'boolean' &&
    typeof data.doctorType === 'string' &&
    Array.isArray(data.tests) &&
    typeof data.message === 'string';
  if (!ok) throw new Error('answer has the wrong shape');
  return data;
};

// Same question again (e.g. "bukhar hai" asked by many people) -> answer from memory, instantly.
// The key is a hash of the cleaned-up text, so the patient's words are not kept in memory.
// Only the AI's answer is cached; the doctors and labs are always looked up fresh.
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map();
const cacheKey = (text, language, testNames) =>
  crypto
    .createHash('sha256')
    .update(`${modelName()}|${language}|${testNames.join(',')}|${text.toLowerCase().replace(/\s+/g, ' ').trim()}`)
    .digest('hex');

const fromCache = (key) => {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return structuredClone(hit.answer);
};
const saveToCache = (key, answer) => {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value); // drop the oldest
  cache.set(key, { answer: structuredClone(answer), expiresAt: Date.now() + CACHE_TTL_MS });
};

// Ask Gemini. Returns the raw parsed JSON; the controller validates every field again.
export const askAssistant = async ({ text, language, testNames }) => {
  const key = cacheKey(text, language, testNames);
  const cached = fromCache(key);
  if (cached) return cached;

  const started = Date.now();
  const fallbacks = fallbackModelNames();
  const skipMain = fallbacks.length > 0 && Date.now() < mainBusyUntil;
  const models = [
    ...(skipMain ? [] : [[modelName(), MAIN_TIMEOUT_MS, true]]),
    ...fallbacks.map((name) => [name, FALLBACK_TIMEOUT_MS, false]),
  ];

  for (const [model, timeout, lowThinking] of models) {
    try {
      const answer = parseAnswer(await callModel(model, timeout, { text, language, testNames }, { lowThinking }));
      // Log only the model and the time, never the patient's text
      console.log(`AI answer from ${model} in ${Date.now() - started} ms`);
      saveToCache(key, answer);
      return answer;
    } catch (err) {
      console.error(`Gemini ${model} failed (${errorReason(err)})`);
      if (model === modelName() && isBusyError(err)) mainBusyUntil = Date.now() + BUSY_PAUSE_MS;
    }
  }
  throw new AiUnavailableError('AI request failed');
};
