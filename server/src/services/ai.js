import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SPECIALTIES } from '../constants.js';

// Google Gemini (free tier), called ONLY from the server. The API key never reaches the browser.
// The models can be changed on Render with AI_MODEL / AI_FALLBACK_MODEL, without touching the code.
// Read when used (not at import time), because dotenv loads .env after the imports run.
const modelName = () => process.env.AI_MODEL || 'gemini-4-hydrogen';
// A small, fast model used when the main one is busy (503), out of free quota (429) or slow.
// Set AI_FALLBACK_MODEL=off to switch the fallback off.
const fallbackModelName = () => {
  const name = process.env.AI_FALLBACK_MODEL ?? 'gemini-flash-lite-latest';
  return name && name !== 'off' && name !== modelName() ? name : null;
};
export const NO_DOCTOR = 'None';

// Time limits: the main model gets 8 s, the fallback 6 s, so a patient waits at most ~15 s
// even on a bad day (it used to be up to 24 s). A normal answer takes 1-5 s.
const MAIN_TIMEOUT_MS = 8_000;
const FALLBACK_TIMEOUT_MS = 6_000;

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

// Models "think" before answering by default, which is slow. Our task is simple, so we ask for
// a LOW thinking level. Models that don't support it are remembered and asked without it.
const noThinkingLevel = new Set();
const isThinkingNotSupported = (err) => err?.status === 400 && /thinking/i.test(String(err.message));

const callModel = async (model, timeout, { text, language, testNames }) => {
  const config = {
    systemInstruction: systemPrompt(language, testNames),
    responseMimeType: 'application/json',
    responseJsonSchema: responseSchema(testNames),
    temperature: 0.2, // steady, predictable answers
    httpOptions: { timeout },
    ...(!noThinkingLevel.has(model) && { thinkingConfig: { thinkingLevel: 'LOW' } }),
  };
  try {
    return await getClient().models.generateContent({ model, contents: text, config });
  } catch (err) {
    if (!config.thinkingConfig || !isThinkingNotSupported(err)) throw err;
    noThinkingLevel.add(model);
    const { thinkingConfig, ...withoutThinking } = config; // eslint-disable-line no-unused-vars
    return getClient().models.generateContent({ model, contents: text, config: withoutThinking });
  }
};

const parseAnswer = (response) => {
  const data = JSON.parse(response.text);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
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
  const fallback = fallbackModelName();
  const skipMain = fallback && Date.now() < mainBusyUntil;
  const models = [
    [skipMain ? null : modelName(), MAIN_TIMEOUT_MS],
    [fallback, FALLBACK_TIMEOUT_MS],
  ].filter(([model]) => model);

  for (const [model, timeout] of models) {
    try {
      const answer = parseAnswer(await callModel(model, timeout, { text, language, testNames }));
      // Log only the model and the time, never the patient's text
      console.log(`AI answer from ${model} in ${Date.now() - started} ms`);
      saveToCache(key, answer);
      return answer;
    } catch (err) {
      console.error(`Gemini ${model} failed (${err.status ?? err.name ?? 'error'})`);
      if (model === modelName() && isBusyError(err)) mainBusyUntil = Date.now() + BUSY_PAUSE_MS;
    }
  }
  throw new AiUnavailableError('AI request failed');
};
