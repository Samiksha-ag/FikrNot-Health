// Languages the app supports. Labels are written in their own script
// so people can recognise their language even if they can't read the other one.
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
];

export const DEFAULT_LANGUAGE = 'en';

export const SUPPORTED_CODES = LANGUAGES.map((l) => l.code);
