import { useCallback, useEffect, useMemo, useState } from 'react';
import LanguageContext from './LanguageContext';
import translations from './translations';
import { DEFAULT_LANGUAGE, SUPPORTED_CODES } from './languages';

const STORAGE_KEY = 'fikrnot_language';

// Reads "home.verify.title" from a nested object
const lookup = (dictionary, key) =>
  key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary);

// English by default; remember the user's choice in the browser
const getInitialLanguage = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  return SUPPORTED_CODES.includes(saved) ? saved : DEFAULT_LANGUAGE;
};

export default function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  // Tell the browser (and screen readers) which language the page is in
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (!SUPPORTED_CODES.includes(code)) return;
    localStorage.setItem(STORAGE_KEY, code);
    setLanguageState(code);
  }, []);

  // t('dashboard.greeting', { name: 'Asha' }) -> "Welcome, Asha"
  // Falls back to English, then to the key itself, so the UI never shows "undefined"
  const t = useCallback(
    (key, vars) => {
      const value =
        lookup(translations[language], key) ?? lookup(translations[DEFAULT_LANGUAGE], key) ?? key;

      if (typeof value === 'string' && vars) {
        return value.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
      }
      return value;
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
